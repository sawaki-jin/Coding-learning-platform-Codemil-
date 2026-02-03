// QuestionPage.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchQuestionById } from '../api';
import BlocklyComponent, { BlocklyComponentHandle } from '../components/BlocklyComponent';
import Interpreter from 'js-interpreter';
import * as monaco from 'monaco-editor';
import { usePyodide } from '../hooks/usePyodide';
import CodeEditor from '../components/CodeEditor';
import { getAuth } from 'firebase/auth';

import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import type { BlocklyLang } from '../components/BlocklyComponent';

type Tab = 'problem' | 'sample' | 'result';
type EditorLang = 'javascript' | 'python';
type BuiltPair = { idx: number; input: string; expected: string };

interface Question {
    question_id: number;
    title: string;
    question: string | null;
    creator_id: number | null;
    creatorName: string | null;
    category: string;
    difficulty: 'やさしい' | 'ふつう' | 'むずかしい';
    teacher_id: number | null;

    constraints: string | null;
    input_format: string | null;
    input_desc: string | null;
    output_format: string | null;
    output_desc: string | null;
    hint: string | null;

    sample_input1: string | null;
    sample_input2: string | null;
    sample_input3: string | null;
    sample_answer1: string | null;
    sample_answer2: string | null;
    sample_answer3: string | null;

    correct_input1: string | null;
    correct_input2: string | null;
    correct_input3: string | null;
    correct_input4: string | null;
    correct_input5: string | null;
    correct_answer1: string | null;
    correct_answer2: string | null;
    correct_answer3: string | null;
    correct_answer4: string | null;
    correct_answer5: string | null;

    limited_question?: 0 | 1;

    limited_question_id?: number | null;
    limited_event_start_at?: string | null;
    limited_event_end_at?: string | null;

    locked_before_event?: 0 | 1;
}

const Md: React.FC<{ text: string }> = ({ text }) => (
    <div className="prose max-w-none">
        <ReactMarkdown remarkPlugins={[remarkMath, remarkBreaks]} rehypePlugins={[rehypeKatex]}>
        {text}
        </ReactMarkdown>
    </div>
);

const nonEmpty = (v: string | null | undefined) => (v ?? '').trim().length > 0;
const toDate = (s: string | null | undefined): Date | null => (s ? new Date(s.replace(' ', 'T')) : null);
const fmt = (d: Date | null): string => (d ? d.toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' }) : '未設定');

const norm = (s: string) => (s ?? '').replace(/\r\n/g, '\n').trimEnd();

const buildSamples = (q: Question | null): BuiltPair[] => {
    if (!q) return [];
    const raw = [
        { i: q.sample_input1, e: q.sample_answer1 },
        { i: q.sample_input2, e: q.sample_answer2 },
        { i: q.sample_input3, e: q.sample_answer3 },
    ];
    const arr: BuiltPair[] = [];
    raw.forEach((p, idx) => {
        const i = (p.i ?? '').toString();
        const e = (p.e ?? '').toString();
        if (i.length > 0 && e.length > 0) arr.push({ idx: idx + 1, input: i, expected: e });
    });
    return arr;
};

const buildCorrects = (q: Question | null): BuiltPair[] => {
    if (!q) return [];
    const raw = [
        { i: q.correct_input1, e: q.correct_answer1 },
        { i: q.correct_input2, e: q.correct_answer2 },
        { i: q.correct_input3, e: q.correct_answer3 },
        { i: q.correct_input4, e: q.correct_answer4 },
        { i: q.correct_input5, e: q.correct_answer5 },
    ];
    const arr: BuiltPair[] = [];
    raw.forEach((p, idx) => {
        const i = (p.i ?? '').toString();
        const e = (p.e ?? '').toString();
        if (i.length > 0 && e.length > 0) arr.push({ idx: idx + 1, input: i, expected: e });
    });
    return arr;
};

const initialCodeMap: Record<'javascript' | 'python', string> = {
    javascript: `// JavaScript の初期コード
// 標準入力は input() で取得（空白区切り）
// 1行丸ごとは line_input() で取得
// 文字列トークンは text_input() で取得
console.log("Hello,Codemil!");`,
    python: `# Python の初期コード
# 標準入力は input() で取得（空白区切り）
# 1行丸ごとは line_input() で取得
# 文字列トークンは text_input() で取得
print("Hello,Codemil!")`,
};

/* ─────────────────────────────────────────
 * 出力クリップ設定（必要に応じて調整）
 * ────────────────────────────────────────*/
const MAX_OUTPUT_LINES = 200;
const MAX_OUTPUT_CHARS = 20000;
function clipOutput(raw: string): string {
    const safe = raw.replace(/\0/g, '');
    const lines = safe.split(/\r?\n/);
    let clipped = lines.slice(0, MAX_OUTPUT_LINES).join('\n');
    if (clipped.length > MAX_OUTPUT_CHARS) clipped = clipped.slice(0, MAX_OUTPUT_CHARS);
    const overLines = lines.length > MAX_OUTPUT_LINES;
    const overChars = safe.length > MAX_OUTPUT_CHARS;
    return overLines || overChars
        ? `${clipped}\n…(出力を一部省略しました: 行数/文字数の上限を超えました)`
        : clipped;
}

/* ─────────────────────────────────────────────────────────────
 * 無限ループ検知付き JS 実行（js-interpreter ステップ実行）
 * 複数行出力の蓄積 + クリップ対応
 *
 * 重要: stdin から
 *  - input(): トークン(空白区切り)を順番に読む（数値っぽいなら数値化）
 *  - text_input(): トークンを順番に読む（文字列固定）
 *  - line_input(): 行を順番に読む（空行も保持）
 * ────────────────────────────────────────────────────────────*/
async function runJsWithTimeout(
    code: string,
    stdin: string,
    opts?: { timeoutMs?: number; maxSteps?: number }
): Promise<{ output?: string; error?: string }> {
    const timeoutMs = opts?.timeoutMs ?? 3000;
    const maxSteps = opts?.maxSteps ?? 1_000_000;

    return await new Promise((resolve) => {
        let outputLines: string[] = [];
        const start = Date.now();
        let steps = 0;
        let timedOut = false;

        const init = (itp: Interpreter, global: any) => {
        const con = itp.createObject(itp.OBJECT);
        itp.setProperty(global, 'console', con);
        itp.setProperty(
            con,
            'log',
            itp.createNativeFunction((...a: unknown[]) => {
            if (outputLines.length < MAX_OUTPUT_LINES) {
                const line = String(a.map(String).join(' '));
                const current = outputLines.join('\n');
                const sep = current ? '\n' : '';
                if ((current + sep + line).length <= MAX_OUTPUT_CHARS) {
                outputLines.push(line);
                } else {
                const remain = MAX_OUTPUT_CHARS - current.length - sep.length;
                if (remain > 0) outputLines.push(line.slice(0, remain));
                }
            }
            })
        );

        const raw = (stdin ?? '').replace(/\r\n/g, '\n');
        const tokenQueue = raw.trim().length ? raw.trim().split(/\s+/) : [];
        const lineQueue = raw.split('\n'); // 空行も保持

        const inputFn = itp.createNativeFunction(() => {
            const v = tokenQueue.shift() ?? '';
            const n = Number(v);
            return isNaN(n) ? v : n;
        });

        const textInputFn = itp.createNativeFunction(() => {
            return String(tokenQueue.shift() ?? '');
        });

        const lineInputFn = itp.createNativeFunction(() => {
            return String(lineQueue.shift() ?? '');
        });

        itp.setProperty(global, 'input', inputFn);
        itp.setProperty(global, 'prompt', inputFn);
        itp.setProperty(global, 'text_input', textInputFn);
        itp.setProperty(global, 'line_input', lineInputFn);

        itp.setProperty(global, 'alert', itp.createNativeFunction(() => {}));
        };

        let interpreter: Interpreter;
        try {
        interpreter = new Interpreter(code, init);
        } catch (e) {
        resolve({ error: `実行エラー: ${e instanceof Error ? e.message : String(e)}` });
        return;
        }

        const stepChunk = () => {
        try {
            let chunk = 0;
            let finished = false;

            while (true) {
            const cont = interpreter.step();
            if (!cont) {
                finished = true;
                break;
            }
            steps++;
            chunk++;
            if (steps > maxSteps || Date.now() - start > timeoutMs) {
                timedOut = true;
                break;
            }
            if (chunk > 2000) break;
            }

            if (timedOut) {
            resolve({ error: '実行を中断しました（無限ループ/タイムアウトの可能性）' });
            return;
            }
            if (finished) {
            const raw = outputLines.length ? outputLines.join('\n') : '(出力なし)';
            resolve({ output: clipOutput(raw) });
            return;
            }
            setTimeout(stepChunk, 0);
        } catch (e) {
            resolve({ error: `実行エラー: ${e instanceof Error ? e.message : String(e)}` });
        }
        };

        stepChunk();
    });
}

const QuestionPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const nav = useNavigate();
    const bRef = useRef<BlocklyComponentHandle>(null);

    const [q, setQ] = useState<Question | null>(null);
    const [tab, setTab] = useState<Tab>('problem');
    const [mode, setMode] = useState<'blockly' | 'editor'>('blockly');

    const [editorLang, setEditorLang] = useState<EditorLang>('javascript');
    const [blocklyLang, setBlocklyLang] = useState<BlocklyLang>('javascript');
    const [editorCode, setEditorCode] = useState(initialCodeMap['javascript']);

    const pyodide = usePyodide();
    useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

    const [outsSamples, setOutsSamples] = useState<(string | null)[]>([]);
    const [outsCorrects, setOutsCorrects] = useState<(string | null)[]>([]);
    const [summary, setSummary] = useState<{ pass: number; total: number } | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [resultFlags, setResultFlags] = useState<boolean[]>([]);
    const [score, setScore] = useState<number>(0);

    const [favorited, setFavorited] = useState(false);
    const [favSaving, setFavSaving] = useState(false);

    const startedRef = useRef(false);
    const [showEndedModal, setShowEndedModal] = useState(false);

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

    async function postLimitedStart(questionId: number) {
        try {
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();
        await fetch(`/api/questions/${questionId}/limited/start`, {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            credentials: 'include',
            body: JSON.stringify({ start_time: new Date().toISOString() }),
        });
        } catch (e) {
        console.warn('limited start failed:', e);
        }
    }

    async function postLimitedFinish(questionId: number, s: number) {
        try {
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();
        await fetch(`/api/questions/${questionId}/limited/finish`, {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            credentials: 'include',
            body: JSON.stringify({ completed_time: new Date().toISOString(), score: s }),
        });
        } catch (e) {
        console.warn('limited finish failed:', e);
        }
    }

    useEffect(() => {
        if (!id) return;
        fetchQuestionById(+id).then((data) => {
        setQ(data);
        setOutsSamples(new Array(buildSamples(data).length).fill(null));
        setOutsCorrects(new Array(buildCorrects(data).length).fill(null));

        const s = toDate(data?.limited_event_start_at);
        const e = toDate(data?.limited_event_end_at);
        const now = new Date();
        const within =
            data?.limited_question === 1 && !!s && !!e && now.getTime() > s.getTime() && now.getTime() < e.getTime();
        if (within && !startedRef.current) {
            startedRef.current = true;
            postLimitedStart(data.question_id);
        }

        const after = data?.limited_question === 1 && !!e && now.getTime() >= e.getTime();
        if (after) {
            try {
            const key = `endedModalShown:${data.question_id}`;
            const seen = localStorage.getItem(key);
            if (!seen) {
                setShowEndedModal(true);
                localStorage.setItem(key, '1');
            }
            } catch {}
        }
        });
    }, [id]);

    useEffect(() => {
        const fetchFav = async () => {
        if (!showModal || !q) return;
        try {
            const auth = getAuth();
            const token = await auth.currentUser?.getIdToken();
            const res = await fetch(`/api/questions/${q.question_id}/progress`, {
            headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            credentials: 'include',
            });
            if (res.ok) {
            const data = await res.json();
            setFavorited(!!data?.favorite);
            }
        } catch {}
        };
        fetchFav();
    }, [showModal, q]);

    const reset = () => {
        bRef.current?.reset();
        setOutsSamples(new Array(buildSamples(q).length).fill(null));
        setOutsCorrects(new Array(buildCorrects(q).length).fill(null));
        setResultFlags([]);
        setScore(0);
        setSummary(null);
        setEditorCode(initialCodeMap[editorLang]);
    };

    /* ─────────────────────────────────────────────────────────────
    * 入力付き実行（JS/Python）: 無限ループ/タイムアウト検知 + 多行出力
    *
    * Python/JS ともに stdin から
    *  - input(): トークン(空白区切り)を順番に読む（数値っぽいなら数値化）
    *  - text_input(): トークンを順番に読む（文字列固定）
    *  - line_input(): 行を順番に読む（空行も保持）
    * ────────────────────────────────────────────────────────────*/
    const runWithInput = async (stdin: string): Promise<string | null> => {
        const usingBlockly = mode === 'blockly';
        const selectedLang: BlocklyLang = usingBlockly ? blocklyLang : (editorLang as BlocklyLang);

        const execLang: 'javascript' | 'python' =
        usingBlockly && selectedLang === 'php' ? 'javascript' : (selectedLang as 'javascript' | 'python');

        const code = usingBlockly ? bRef.current?.getCode(execLang) ?? '' : editorCode;
        if (!code) return null;

        if (execLang === 'javascript') {
        const { output, error } = await runJsWithTimeout(code, stdin, { timeoutMs: 3000, maxSteps: 1_000_000 });
        return error ? error : output ?? '(出力なし)';
        }

        // execLang === 'python'
        if (!pyodide) return '⏳ Pyodide 読み込み中…';

        let printed = '';
        pyodide.setStdout({ batched: (s: string) => (printed += s) });

        const raw = (stdin ?? '').replace(/\r\n/g, '\n');
        const token = JSON.stringify(raw);
        const buf = interruptRef.current;
        if (buf) buf[0] = 0;
        const timer = setTimeout(() => {
        try {
            if (buf) buf[0] = 2;
        } catch {}
        }, 3000);

        try {
        await pyodide.runPythonAsync(
            [
            `_raw = ${token}`,
            `_tokens = _raw.split()`,
            `_lines = _raw.split('\\n')`,
            `def _cast(_s):`,
            `    try:`,
            `        return int(_s) if _s.replace(".", "", 1).isdigit() else _s`,
            `    except Exception:`,
            `        return _s`,
            `def input(prompt=""):`,
            `    return _cast(_tokens.pop(0)) if _tokens else ""`,
            `def text_input():`,
            `    return (_tokens.pop(0) if _tokens else "")`,
            `def line_input():`,
            `    return (_lines.pop(0) if _lines else "")`,
            ].join('\n')
        );

        await pyodide.runPythonAsync(code);
        return clipOutput(printed || '(出力なし)');
        } catch (e: any) {
        const msg = e?.message ? String(e.message) : String(e);
        if (msg.includes('KeyboardInterrupt')) return '実行を中断しました（無限ループ/タイムアウトの可能性）';
        return `実行エラー: ${msg}`;
        } finally {
        clearTimeout(timer);
        try {
            if (buf) buf[0] = 0;
        } catch {}
        pyodide.setStdout({});
        }
    };

    const runSamples = async () => {
        if (!q) return;
        const samples = buildSamples(q);
        const results: (string | null)[] = [];
        for (const s of samples) {
        const out = await runWithInput(s.input);
        results.push(out);
        }
        setOutsSamples(results);
        setTab('sample');
    };

    const judge = async () => {
        if (!q) return;
        if (!canJudge) {
        alert('この問題は現在の期間では採点できません。');
        return;
        }
        const corrects = buildCorrects(q);
        const results: (string | null)[] = [];
        const flags: boolean[] = [];
        let correctCount = 0;

        for (const c of corrects) {
        const o = await runWithInput(c.input);
        results.push(o);
        const ok = norm(o ?? '') === norm(c.expected ?? '');
        flags.push(ok);
        if (ok) correctCount += 1;
        }

        setOutsCorrects(results);
        setResultFlags(flags);

        const total = corrects.length;
        const per = Math.floor(100 / Math.max(1, total));
        const rawScore = per * correctCount;
        const finalScore = correctCount === total ? 100 : rawScore;

        setScore(finalScore);
        setSummary({ pass: correctCount, total });
        setTab('result');
        setShowModal(true);

        try {
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();
        const res = await fetch(`/api/questions/${q.question_id}/progress`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            credentials: 'include',
            body: JSON.stringify({ score: finalScore }),
        });
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            console.warn('progress save failed:', res.status, text);
        }
        } catch (e) {
        console.warn('progress save error:', e);
        }

        if (q.limited_question === 1) {
        postLimitedFinish(q.question_id, finalScore);
        }
    };

    const toggleFavorite = async () => {
        if (!q || favSaving) return;
        try {
        setFavSaving(true);
        const auth = getAuth();
        const token = await auth.currentUser?.getIdToken();
        const next = !favorited;

        const res = await fetch(`/api/questions/${q.question_id}/favorite`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            credentials: 'include',
            body: JSON.stringify({ favorite: next }),
        });

        if (!res.ok) {
            const t = await res.text().catch(() => '');
            console.warn('favorite toggle failed:', res.status, t);
            return;
        }
        setFavorited(next);
        } finally {
        setFavSaving(false);
        }
    };

    if (!q) return <p className="p-4">Loading...</p>;

    const now = new Date();
    const start = toDate(q?.limited_event_start_at);
    const end = toDate(q?.limited_event_end_at);
    const isLimited = q?.limited_question === 1;

    const isWithin = isLimited && !!start && !!end && now.getTime() > start.getTime() && now.getTime() < end.getTime();
    const isBefore = isLimited && !!start && now.getTime() <= start.getTime();
    const isAfter = isLimited && !!end && now.getTime() >= end.getTime();

    const canJudge = isLimited ? isWithin : true;
    const canEditRun = !isBefore;

    const hideProblem = isBefore || q.locked_before_event === 1;

    if (hideProblem) {
        return (
        <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center bg-slate-50/60 p-4">
            <div className="bg-white rounded-2xl p-6 shadow-xl border max-w-[560px] w-[92%] text-center">
            <h3 className="text-lg font-bold mb-2">この期間限定問題はまだ公開前です</h3>
            <p className="text-slate-600 mb-4">
                公開期間（<b>{fmt(start)}</b> 〜 <b>{fmt(end)}</b>）になったら閲覧・操作できます。
                <br />
                現在は問題文の閲覧・実行・採点はできません。
            </p>
            <div className="flex items-center justify-center gap-2">
                <button onClick={() => nav(-1)} className="px-4 py-2 rounded-xl border bg-white hover:bg-gray-50">
                ← 戻る
                </button>
                <button onClick={() => window.location.reload()} className="px-4 py-2 rounded-xl border bg-white hover:bg-gray-50">
                再読み込み
                </button>
            </div>
            </div>
        </div>
        );
    }

    const samples = buildSamples(q);
    const corrects = buildCorrects(q);

    return (
        <div className="flex flex-col h-[calc(100vh-3.5rem)]">
        {/* ヘッダー */}
        <div className="qp-header flex flex-nowrap items-center gap-3 px-4 py-3 bg-white/70 backdrop-blur border-b overflow-x-auto whitespace-nowrap">
            <button onClick={() => nav(-1)} className="px-3 py-2 rounded-xl border hover:bg-gray-50">
            ← 戻る
            </button>
            {(['problem', 'sample', 'result'] as const).map((t) => (
            <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-xl border ${
                tab === t ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-gray-50'
                }`}
            >
                {t === 'problem' ? '問題文' : t === 'sample' ? 'サンプルケース' : '採点結果'}
            </button>
            ))}

            <div className="ml-auto flex items-center gap-3">
            {/* エディタ切替 */}
            <div className="flex rounded-xl border overflow-hidden">
                <button
                onClick={() => setMode('blockly')}
                className={`px-4 py-2 ${mode === 'blockly' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                ビジュアルエディタ
                </button>
                <button
                onClick={() => setMode('editor')}
                className={`px-4 py-2 ${mode === 'editor' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                テキストエディタ
                </button>
            </div>

            {/* 言語切替 */}
            <select
                value={editorLang}
                onChange={(e) => {
                const nl = e.target.value as EditorLang;
                setEditorLang(nl);
                setEditorCode(initialCodeMap[nl]);
                }}
                className="border rounded-lg px-2 py-1"
            >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
            </select>

            {/* アクション群 */}
            <button
                onClick={reset}
                disabled={!canEditRun}
                className={`px-3 py-2 rounded-xl border ${!canEditRun ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                title={!canEditRun ? '公開前は初期化できません' : undefined}
            >
                初期化
            </button>
            <button
                onClick={runSamples}
                disabled={!canEditRun}
                className={`px-4 py-2 rounded-xl shadow-sm bg-white border ${!canEditRun ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                title={!canEditRun ? '公開前はサンプル実行できません' : undefined}
            >
                サンプル実行
            </button>
            <button
                onClick={judge}
                disabled={!canJudge}
                className={`px-4 py-2 rounded-xl shadow-sm text-white ${
                !canJudge ? 'bg-blue-400 opacity-60 cursor-not-allowed' : 'bg-blue-600'
                }`}
                title={!canJudge ? '採点は開催期間中のみ可能です' : undefined}
            >
                採点
            </button>
            </div>
        </div>

        {/* 本体 */}
        <div className="flex flex-1 min-h-0 bg-slate-50/60">
            {/* 左：問題/サンプル/採点 */}
            <aside className="shrink-0 border-r px-5 py-4 overflow-y-auto" style={{ flex: '0 0 clamp(320px,50%,640px)' }}>
            {isLimited && (
                <div className="mb-3 text-xs text-slate-600">
                開催期間: <b>{fmt(start)}</b> 〜 <b>{fmt(end)}</b>{' '}
                {!isWithin && isAfter && (
                    <span className="text-amber-700">(イベントは終了しました。採点はできませんがテストコーディングは可能です)</span>
                )}
                {!isWithin && !isAfter && <span className="text-amber-700">(期間外です)</span>}
                </div>
            )}

            {tab === 'problem' && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm space-y-6">
                <div>
                    <h2 className="font-bold text-lg mb-1">{q.title ?? `問題 #${q.question_id}`}</h2>
                    <p className="text-sm text-slate-500 mb-2 flex items-center gap-2 flex-wrap">
                    <span>カテゴリ: {q.category}</span>
                    <span> / 作成: {q.creatorName ?? '（不明）'}</span>
                    <span
                        className={`px-2 py-0.5 text-[11px] rounded-full ${
                        q.difficulty === 'やさしい'
                            ? 'bg-green-100 text-green-700'
                            : q.difficulty === 'ふつう'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                    >
                        難易度: {q.difficulty}
                    </span>
                    {q.limited_question === 1 && (
                        <span className="px-2 py-0.5 text-[11px] rounded-full bg-purple-100 text-purple-700">期間限定</span>
                    )}
                    </p>
                </div>

                {nonEmpty(q.question) && (
                    <section>
                    <h3 className="font-semibold mb-1">問題文</h3>
                    <Md text={q.question!} />
                    </section>
                )}

                {nonEmpty(q.constraints) && (
                    <section>
                    <h3 className="font-semibold mb-1">制約</h3>
                    <div className="border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                        <Md text={q.constraints!} />
                    </div>
                    </section>
                )}

                {(nonEmpty(q.input_desc) || nonEmpty(q.input_format)) && (
                    <section>
                    <h3 className="font-semibold mb-1">入力</h3>
                    {nonEmpty(q.input_desc) && <Md text={q.input_desc!} />}
                    {nonEmpty(q.input_format) && (
                        <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                        <Md text={q.input_format!} />
                        </div>
                    )}
                    </section>
                )}

                {(nonEmpty(q.output_desc) || nonEmpty(q.output_format)) && (
                    <section>
                    <h3 className="font-semibold mb-1">出力</h3>
                    {nonEmpty(q.output_desc) && <Md text={q.output_desc!} />}
                    {nonEmpty(q.output_format) && (
                        <div className="mt-2 border rounded-md bg-gray-50 px-4 py-3 whitespace-pre-wrap font-mono text-[0.95rem]">
                        <Md text={q.output_format!} />
                        </div>
                    )}
                    </section>
                )}

                {nonEmpty(q.hint) && (
                    <section>
                    <h3 className="font-semibold mb-1">ヒント</h3>
                    <Md text={q.hint!} />
                    </section>
                )}
                </div>
            )}

            {tab === 'sample' && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                <h2 className="font-bold text-lg mb-4">サンプルケース</h2>
                <table className="table-auto w-full text-sm border rounded-xl overflow-hidden">
                    <thead className="bg-slate-50">
                    <tr>
                        <th className="border px-2 py-2 w-14">#</th>
                        <th className="border px-2 py-2">入力</th>
                        <th className="border px-2 py-2">期待</th>
                        <th className="border px-2 py-2">結果</th>
                        <th className="border px-2 py-2">判定</th>
                    </tr>
                    </thead>
                    <tbody>
                    {samples.map((s, i) => {
                        const out = outsSamples[i] ?? '未実行';
                        const ok = norm(out ?? '') === norm(s.expected ?? '');
                        return (
                        <tr key={s.idx}>
                            <td className="border px-2 py-2 text-center">{s.idx}</td>
                            <td className="border px-2 py-2 whitespace-pre-wrap break-words max-h-40 overflow-auto">{s.input}</td>
                            <td className="border px-2 py-2 whitespace-pre-wrap break-words max-h-40 overflow-auto">{s.expected}</td>
                            <td className="border px-2 py-2 whitespace-pre-wrap break-words max-h-40 overflow-auto">{out ?? '未実行'}</td>
                            <td className="border px-2 py-2 text-center whitespace-nowrap">
                            <span
                                className={`px-2 py-1 text-xs rounded-full ${
                                out === null ? 'bg-slate-100 text-slate-700' : ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                }`}
                            >
                                {out === null ? '未実行' : ok ? '正解' : '不正解'}
                            </span>
                            </td>
                        </tr>
                        );
                    })}
                    </tbody>
                </table>
                </div>
            )}

            {tab === 'result' && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm space-y-4">
                <h2 className="font-bold text-lg">採点結果</h2>

                <div className="text-base">
                    スコア: <b>{score}</b> / 100
                    {summary && <span className="ml-3 text-slate-600 text-sm">( 正解 {summary.pass} / 全部 {summary.total} )</span>}
                </div>

                <div className="flex flex-wrap gap-2">
                    {resultFlags.length === 0 ? (
                    <span className="text-slate-500">まだ採点していません</span>
                    ) : (
                    resultFlags.map((ok, idx) => (
                        <span
                        key={idx}
                        className={'px-3 py-1 rounded-full text-xs ' + (ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700')}
                        >
                        #{idx + 1} {ok ? '正解' : '不正解'}
                        </span>
                    ))
                    )}
                </div>

                <button onClick={() => setShowModal(true)} className="px-3 py-2 rounded-xl border hover:bg-gray-50">
                    ウィンドウで表示
                </button>
                </div>
            )}
            </aside>

            {/* 右：エディタ */}
            <section className="flex-1 flex min-h-0 relative">
            {/* ビジュアルエディタ */}
            <div
                className={`absolute inset-x-0 top-0 ${mode !== 'blockly' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
                style={{ bottom: 0, transition: 'opacity .15s ease' }}
            >
                <BlocklyComponent
                ref={bRef}
                // 互換のため props は残していても、BlocklyComponent 側は参照していません（現状）
                textInput={q.correct_input1 ?? ''}
                answer1={q.correct_answer1 ?? ''}
                language={blocklyLang}
                onLanguageChange={(lang) => {
                    setBlocklyLang(lang);
                }}
                />
            </div>

            {/* テキストエディタ */}
            <div
                className={`absolute inset-x-0 top-0 ${mode !== 'editor' ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
                style={{ bottom: 0, transition: 'opacity .15s ease' }}
            >
                <CodeEditor
                language={editorLang}
                stdin={q.correct_input1 ?? ''}
                code={editorCode}
                onChange={setEditorCode}
                isVisible={mode === 'editor'}
                />
            </div>
            </section>
        </div>

        {/* 下部ステータスバー */}
        <div className="px-4 py-2 border-t bg-white/70 text-xs text-slate-600 flex items-center gap-4">
            <span>
            モード: <b>{mode === 'blockly' ? 'ビジュアルエディタ' : 'テキストエディタ'}</b>
            </span>
            <span>
            言語: <b>{mode === 'blockly' ? blocklyLang : editorLang}</b>
            </span>
        </div>

        {/* 採点結果モーダル */}
        {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
            <div className="w-[min(720px,92vw)] max-h-[90vh] rounded-2xl bg-white shadow-xl border flex flex-col overflow-hidden">
                <div className="sticky top-0 z-10 p-4 bg-white/95 backdrop-blur border-b flex items-center justify-between">
                <h3 className="font-bold">採点結果</h3>
                <button className="px-2 py-1 rounded-lg border hover:bg-gray-50" onClick={() => setShowModal(false)}>
                    ×
                </button>
                </div>

                <div className="min-h-0 overflow-auto p-4 space-y-4">
                <div className="text-base">
                    スコア: <b>{score}</b> / 100
                    {summary && <span className="ml-3 text-slate-600 text-sm">( 正解 {summary.pass} / 全部 {summary.total} )</span>}
                </div>

                <div className="flex flex-wrap gap-2">
                    {resultFlags.length === 0 ? (
                    <span className="text-slate-500">まだ採点を実行していません。</span>
                    ) : (
                    resultFlags.map((ok, idx) => (
                        <span
                        key={idx}
                        className={'px-3 py-1 rounded-full text-xs ' + (ok ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700')}
                        >
                        #{idx + 1} {ok ? '正解' : '不正解'}
                        </span>
                    ))
                    )}
                </div>
                </div>

                <div className="sticky bottom-0 z-10 p-3 bg-white/95 backdrop-blur border-t flex items-center justify-between gap-3 flex-wrap">
                {score === 100 && <span className="text-emerald-700 text-sm">満点です！おめでとうございます🎉</span>}

                <div className="ml-auto flex items-center gap-2">
                    <button
                    onClick={toggleFavorite}
                    disabled={favSaving}
                    className={
                        'px-4 py-2 rounded-xl border ' +
                        (favorited ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 'bg-white hover:bg-gray-50')
                    }
                    title={favorited ? 'お気に入りを解除します' : 'この問題をお気に入り登録します'}
                    >
                    {favSaving ? '更新中…' : favorited ? '★ お気に入り済み（クリックで解除）' : '☆ お気に入りに追加'}
                    </button>

                    {score === 100 && q.teacher_id == null && (
                    <button onClick={() => nav('/question')} className="px-4 py-2 rounded-xl shadow-sm bg-emerald-600 text-white hover:opacity-90">
                        問題一覧に戻る
                    </button>
                    )}
                    {score === 100 && q.teacher_id != null && (
                    <button
                        onClick={() => nav('/student/teacher-questions')}
                        className="px-4 py-2 rounded-xl shadow-sm bg-emerald-600 text-white hover:opacity-90"
                    >
                        問題一覧に戻る
                    </button>
                    )}

                    <button className="px-3 py-2 rounded-xl border hover:bg-gray-50" onClick={() => setShowModal(false)}>
                    閉じる
                    </button>
                </div>
                </div>
            </div>
            </div>
        )}

        {/* イベント終了お知らせモーダル */}
        {showEndedModal && isAfter && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-4">
            <div className="w-[min(560px,92vw)] max-h-[90vh] rounded-2xl bg-white shadow-xl border flex flex-col overflow-hidden">
                <div className="sticky top-0 z-10 p-4 bg-white/95 backdrop-blur border-b flex items-center justify-between">
                <h3 className="font-bold">イベントは終了しました</h3>
                <button className="px-2 py-1 rounded-lg border hover:bg-gray-50" onClick={() => setShowEndedModal(false)}>
                    ×
                </button>
                </div>
                <div className="min-h-0 overflow-auto p-4 space-y-3 text-sm text-slate-700">
                <p>
                    この期間限定問題の開催期間は <b>{fmt(start)}</b> 〜 <b>{fmt(end)}</b> でした。
                    <br />
                    <b>採点はできませんが、テストコーディングは可能です。</b>
                </p>
                </div>
                <div className="sticky bottom-0 z-10 p-3 bg-white/95 backdrop-blur border-t flex items-center justify-end">
                <button className="px-4 py-2 rounded-xl border hover:bg-gray-50" onClick={() => setShowEndedModal(false)}>
                    OK
                </button>
                </div>
            </div>
            </div>
        )}
        </div>
    );
};

export default QuestionPage;
