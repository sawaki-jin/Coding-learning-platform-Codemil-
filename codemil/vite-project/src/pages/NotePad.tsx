import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import BlocklyComponent, { BlocklyComponentHandle } from '../components/BlocklyComponent';
import Interpreter from 'js-interpreter';
import { usePyodide } from '../hooks/usePyodide';
import CodeEditor from '../components/CodeEditor';
import type { BlocklyLang } from '../components/BlocklyComponent';

type EditorLang = 'javascript' | 'python';

/*──────── 設定 ────────*/
const TIMEOUT_MS = 3000;
const MAX_STEPS  = 1_000_000;

/*──────── 出力クリップ設定 ────────*/
const MAX_OUTPUT_LINES = 200;
const MAX_OUTPUT_CHARS = 20000;

const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const toHtmlWithBr = (s: string) =>
    escapeHtml(s).replace(/\n/g, '<br>');

function normalizeNewlines(s: string): string {
    return s.replace(/\r\n|\r/g, '\n');
}

function clipOutput(raw: string): string {
    const normalized = normalizeNewlines(raw.replace(/\0/g, ''));
    const lines = normalized.split('\n');
    let clipped = lines.slice(0, MAX_OUTPUT_LINES).join('\n');
    if (clipped.length > MAX_OUTPUT_CHARS) clipped = clipped.slice(0, MAX_OUTPUT_CHARS);
    const overLines = lines.length > MAX_OUTPUT_LINES;
    const overChars = normalized.length > MAX_OUTPUT_CHARS;
    return (overLines || overChars)
        ? `${clipped}\n…(出力を一部省略しました: 行数/文字数の上限を超えました)`
        : clipped;
}

/*──────────────── 初期コード ────────────────*/
const initialCodeMap: Record<'javascript' | 'python' | 'java' | 'c' | 'cpp', string> = {
    javascript: `// JavaScript の初期コード
console.log("Hello, world!");`,
    python: `# Python の初期コード
print("Hello, world!")`,
    java: `// Java の初期コード
class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}`,
    c: `/* C の初期コード */
#include <stdio.h>
int main(void){ printf("Hello, world!\\n"); return 0; }`,
    cpp: `// C++ の初期コード
#include <iostream>
int main(){ std::cout<<"Hello, world!"<<std::endl; return 0; }`,
};

/*──────── JS（js-interpreter）: ステップ実行でタイムアウト検知 ────────*/
async function runJsWithTimeout(
    code: string,
    init: (itp: Interpreter, global: any) => void,
    opts?: { timeoutMs?: number; maxSteps?: number }
): Promise<{ finished: boolean; error?: string }> {
    const timeoutMs = opts?.timeoutMs ?? TIMEOUT_MS;
    const maxSteps  = opts?.maxSteps  ?? MAX_STEPS;

    return await new Promise((resolve) => {
        let interpreter: Interpreter;
        try {
        interpreter = new Interpreter(code, init);
        } catch (e) {
        resolve({ finished: true, error: `実行エラー: ${e instanceof Error ? e.message : String(e)}` });
        return;
        }

        const start = Date.now();
        let steps = 0;
        let timedOut = false;

        const stepChunk = () => {
        try {
            let chunk = 0;
            let finished = false;

            while (true) {
            const cont = interpreter.step();
            if (!cont) { finished = true; break; }
            steps++;
            chunk++;
            if (steps > maxSteps || Date.now() - start > timeoutMs) {
                timedOut = true;
                break;
            }
            if (chunk > 2000) break;
            }

            if (timedOut) {
            resolve({ finished: true, error: '実行を中断しました（無限ループ/タイムアウトの可能性）' });
            return;
            }
            if (finished) {
            resolve({ finished: true });
            return;
            }
            setTimeout(stepChunk, 0);
        } catch (e) {
            resolve({ finished: true, error: `実行エラー: ${e instanceof Error ? e.message : String(e)}` });
        }
        };

        stepChunk();
    });
}

/*──────────────── コンポーネント ────────────────*/
const NotePad: React.FC = () => {
    const nav = useNavigate();
    const bRef = useRef<BlocklyComponentHandle>(null);
    const pyodide = usePyodide();

    const interruptRef = useRef<Int32Array | null>(null);
    useEffect(() => {
        if (pyodide && !interruptRef.current) {
        try {
            const buf = new Int32Array(new SharedArrayBuffer(4));
            interruptRef.current = buf;
            // @ts-ignore
            pyodide.setInterruptBuffer?.(buf);
        } catch {
            interruptRef.current = null;
        }
        }
    }, [pyodide]);

    /* ------ State ------ */
    const [mode, setMode] = useState<'blockly' | 'editor'>('blockly');
    const [editorLang, setEditorLang] = useState<EditorLang>('javascript'); // テキストエディタ実行
    const [blocklyLang, setBlocklyLang] = useState<BlocklyLang>('javascript');
    const [editorCode, setEditorCode] = useState(initialCodeMap.javascript);
    const [output, setOutput] = useState<string>('（まだ実行していません）');
    const [status, setStatus] = useState<'idle' | 'running' | 'error' | 'done'>('idle');

    /*──────── ショートカット ────────*/
    useEffect(() => {
        const h = (e: KeyboardEvent) => {
        const isRun = (e.ctrlKey || e.metaKey) && e.key === 'Enter';
        if (isRun) {
            e.preventDefault();
            run();
        }
        };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [editorLang, mode, editorCode]);

    /*──────── ユーティリティ ────────*/
    const reset = () => {
        bRef.current?.reset();
        setOutput('（まだ実行していません）');
        setEditorCode(initialCodeMap[editorLang]);
        setStatus('idle');
    };

    const copyOutput = async () => {
        try {
        await navigator.clipboard.writeText(output ?? '');
        } catch { /* noop */ }
    };

    /*──────── Interpreter 初期化（console.log / alert / prompt） ────────*/
    const makeInit =
        (push: (s: string) => void) =>
        (itp: Interpreter, global: any) => {
        const con = itp.createObject(itp.OBJECT);
        itp.setProperty(global, 'console', con);

        // 各ログ呼び出しで末尾に1改行を保証（Drillと同等の体験）
        const logFn = itp.createNativeFunction((...a: unknown[]) => {
            const s = a.map(String).join(' ');
            const normalized = normalizeNewlines(s);
            push(normalized + '\n');
        });
        itp.setProperty(con, 'log', logFn);

        const alertFn  = itp.createNativeFunction((m: unknown) => push(String(m) + '\n'));
        const promptFn = itp.createNativeFunction((msg?: unknown) => (window.prompt?.(String(msg ?? '')) ?? ''));

        const itpAny: any = itp as any;
        let win: any;
        if (itpAny.hasProperty ? itpAny.hasProperty(global, 'window') : false) {
            win = itpAny.getProperty(global, 'window');
        } else {
            win = itp.createObject(itp.OBJECT);
            itp.setProperty(global, 'window', win);
        }
        [['alert', alertFn], ['prompt', promptFn]].forEach(([k, fn]) => {
            itp.setProperty(global, k, fn);
            itp.setProperty(win, k, fn);
        });
        };

    /*──────── Pyodide stdout（安全設定） ────────*/
    const setStdoutSafe = (fn: (s: string) => void) => {

    const toText = (chunk: any): string => {
    if (typeof chunk === 'string') return chunk;
    if (typeof chunk === 'number') {
        const b = (chunk & 0xFF) >>> 0;
        return new TextDecoder().decode(Uint8Array.of(b));
    }

    if (chunk instanceof Uint8Array) {
        return new TextDecoder().decode(chunk);
    }

    if (chunk && typeof chunk === 'object' && 'buffer' in chunk && 'byteLength' in chunk) {
        const view = new Uint8Array(
        (chunk as ArrayBufferView).buffer,
        (chunk as any).byteOffset ?? 0,
        (chunk as any).byteLength ?? undefined
        );
        return new TextDecoder().decode(view);
    }

    const isIterable = chunk && typeof chunk[Symbol.iterator] === 'function';
    if (isIterable) {
        try {
        const arr = Array.from(chunk as Iterable<any>);
        if (arr.length && arr.every((x) => typeof x === 'number' && x >= 0 && x <= 255)) {
            return new TextDecoder().decode(Uint8Array.from(arr as number[]));
        }
        } catch { /* noop */ }
    }

    try { return String(chunk); } catch { return ''; }
    };

    try {
        (pyodide as any).setStdout({
        raw: (chunk: any) => { fn(toText(chunk)); }
        });
        return 'raw';
    } catch {}

    try {
        (pyodide as any).setStdout({
        batched: (s: string) => {
            const needsLF = s.length > 0 && !s.endsWith('\n') && !s.endsWith('\r');
            fn(needsLF ? s + '\n' : s);
        }
        });
        return 'batched';
    } catch {}

    (pyodide as any).setStdout({
        write: (s: string) => { fn(s); return s.length; }
    });
    return 'write';
    };



    /*──────── 実行 ────────*/
    const run = async () => {
        const usingBlockly = mode === 'blockly';
        const selectedLang: BlocklyLang = usingBlockly ? blocklyLang : (editorLang as BlocklyLang);

        const execLang: 'javascript' | 'python' =
            usingBlockly && selectedLang === 'php' ? 'javascript' : (selectedLang as 'javascript' | 'python');

        const code = usingBlockly
            ? (bRef.current?.getCode(execLang) ?? '')
            : editorCode;

        if (!code) return;

        setStatus('running');

        // ── JavaScript（js-interpreter ステップ実行）
        if (execLang === 'javascript') {
            let printed = '';
            const init = makeInit((s) => { printed += s; });

            const { error } = await runJsWithTimeout(code, init, { timeoutMs: TIMEOUT_MS, maxSteps: MAX_STEPS });
            if (error) {
                setOutput(error);
                setStatus('error');
            } else {
                setOutput(clipOutput(printed || '(出力なし)'));
                setStatus('done');
            }
            return;
        }

        if (execLang === 'python') {
            // ── Python（Pyodide 割り込み対応）
            if (!pyodide) {
            setOutput('⏳ Pyodide 読み込み中…');
            setStatus('idle');
            return;
            }

            let printed = '';
            const buf = interruptRef.current;
            if (buf) buf[0] = 0;
            const timer = setTimeout(() => { try { if (buf) buf[0] = 2; } catch {} }, TIMEOUT_MS);

            try {
            setStdoutSafe((s: string) => { printed += s; });

            await pyodide.runPythonAsync(code);

            await pyodide.runPythonAsync(`
            import sys
            try:
                sys.stdout.flush()
                sys.stderr.flush()
            except Exception:
                pass
            `);

            setOutput(clipOutput(normalizeNewlines(printed) || '(出力なし)'));
            setStatus('done');
            } catch (e: any) {
            const msg = e?.message ? String(e.message) : String(e);
            if (msg.includes('KeyboardInterrupt')) {
                setOutput('実行を中断しました（無限ループ/タイムアウトの可能性）');
            } else {
                setOutput(`実行エラー: ${msg}`);
            }
            setStatus('error');
            } finally {
            clearTimeout(timer);
            try { if (buf) buf[0] = 0; } catch {}
            try { (pyodide as any).setStdout({}); } catch {}
            try { (pyodide as any).setStderr({}); } catch {}
            }
        }
    };

    /*──────── レンダリング ────────*/
    return (
        <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        <div className="flex items-center gap-3 px-4 py-3 bg-white/70 backdrop-blur border-b">
            <button onClick={() => nav(-1)} className="px-3 py-2 rounded-xl border hover:bg-gray-50">← 戻る</button>
            <div className="ml-auto flex items-center gap-2">
            <span
                className={
                'px-2 py-1 text-xs rounded-full ' +
                (status === 'running'
                    ? 'bg-amber-100 text-amber-700'
                    : status === 'error'
                    ? 'bg-rose-100 text-rose-700'
                    : status === 'done'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-700')
                }
            >
                {status === 'running' ? '実行中…' : status === 'error' ? 'エラー' : status === 'done' ? '完了' : '待機中'}
            </span>
            <div className="w-8" />
            <div className="flex rounded-xl border overflow-hidden">
                <button
                onClick={() => setMode('blockly')}
                className={`px-4 py-2 text-sm ${mode === 'blockly' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                ビジュアルエディタ
                </button>
                <button
                onClick={() => setMode('editor')}
                className={`px-4 py-2 text-sm ${mode === 'editor' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                テキストエディタ
                </button>
            </div>

            <select
                value={editorLang}
                onChange={(e) => {
                    const l = e.target.value as EditorLang;
                    setEditorLang(l);
                    setEditorCode(initialCodeMap[l]);
                }}
                className="border rounded-lg px-2 py-1 text-sm"
                >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
            </select>

            <button onClick={run} className="px-3 py-2 rounded-xl border hover:bg-gray-50">▶ 実行 (Ctrl+Enter)</button>
            <button onClick={reset} className="px-3 py-2 rounded-xl border hover:bg-gray-50">初期化</button>
            </div>
        </div>

        {/* ---------- 本体 ---------- */}
        <div className="flex flex-1 min-h-0 bg-slate-50/60">
            {/* 左: 出力カード */}
            <aside className="shrink-0 border-r px-5 py-4 overflow-y-auto" style={{ flex: '0 0 clamp(320px,40%,560px)' }}>
            <div className="rounded-2xl border bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                <h2 className="font-bold">出力</h2>
                <div className="flex gap-2">
                    <button onClick={copyOutput} className="px-2 py-1 text-xs rounded-lg border hover:bg-gray-50">コピー</button>
                </div>
                </div>
                <div
                className={`break-words text-sm leading-6 rounded-xl border p-3 bg-slate-50
                            min-h-[160px] max-h-[50vh] overflow-auto
                            ${status === 'error' ? 'border-rose-200 bg-rose-50' : 'border-slate-200'}`}
                dangerouslySetInnerHTML={{ __html: toHtmlWithBr(output) }}
                />
            </div>
            </aside>

            {/* 右: Blockly / Editor */}
            <section className="flex-1 flex min-h-0 pb-0 relative">
            {/* Blockly */}
            <div
                className={`absolute inset-x-0 top-0 ${mode !== 'blockly' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
                style={{ bottom: 0, transition: 'opacity .15s ease' }}
            >
                <div className="h-full">
                <BlocklyComponent
                    ref={bRef}
                    textInput=""
                    answer1=""
                    language={blocklyLang}
                    onLanguageChange={(lang) => setBlocklyLang(lang)}
                />
                </div>
            </div>

            {/* Code Editor */}
            <div
                className={`absolute inset-x-0 top-0 ${mode !== 'editor' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
                style={{ bottom: 0, transition: 'opacity .15s ease' }}
            >
                <CodeEditor
                    language={editorLang}
                    stdin=""
                    code={editorCode}
                    onChange={setEditorCode}
                    isVisible={mode === 'editor'}
                />
            </div>
            </section>
        </div>

        {/* ---------- フッター（簡易ステータスバー） ---------- */}
        <div className="px-4 py-2 border-t bg-white/70 text-xs text-slate-600 flex items-center gap-4">
            <span>モード: <b>{mode === 'blockly' ? 'ビジュアルエディタ' : 'テキストエディタ'}</b></span>
            <span>言語: <b>{mode === 'blockly' ? blocklyLang : editorLang}</b></span>
            <span>ショートカット: <b>Ctrl + Enter</b> で実行</span>
        </div>
        </div>
    );
};

export default NotePad;