import {
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
  useState,
} from 'react';
import 'blockly/blocks';
import 'blockly/javascript';
import 'blockly/python';
import * as BlocklyMsgJa from 'blockly/msg/ja';
import '../blockly/customBlock';
import { applyKidsLocale } from '../blockly/localeJaKids';

import { Blockly, javascriptGenerator, phpGenerator } from '../blockly/blocklyInstance';
import { pythonGenerator } from 'blockly/python';
import { KidTheme } from '../blockly/kidTheme';
import { useSettings,JpTextMode } from "@/pages/Setting";
import { buildToolboxKids } from "../blockly/toolboxKids";
import '../blockly/generatorPatches';
import '../blockly/blockly.css';

export type BlocklyLang = 'javascript' | 'python' | 'php';

/* ────────────────────────────────────────
  外部公開ハンドル
──────────────────────────────────────── */
export interface BlocklyComponentHandle {
  reset: () => void;
  resize: () => void;
  getCode: (lang?: BlocklyLang) => string;
  workspace: Blockly.WorkspaceSvg | null;
}

/* ────────────────────────────────────────
  Props（既存互換のためtextInput/answer1は残す）
──────────────────────────────────────── */
interface Props {
  textInput?: string | null;
  answer1?: string | null;
  language: BlocklyLang;
  onLanguageChange?: (lang: BlocklyLang) => void;
}

/* ────────────────────────────────────────
  無限ループ対策: 実行用コードにはトラップ挿入
──────────────────────────────────────── */
const TIMEOUT_MS = 3000; // 実行タイムアウト(ms) 好みで調整

// 実行用: ループガード付きコードを生成（ヘッダ+本体）
function generateWithLoopTrap(
  ws: Blockly.WorkspaceSvg,
  lang: BlocklyLang
): string {
  if (lang === 'javascript') {
    const prevTrap = (javascriptGenerator as any).INFINITE_LOOP_TRAP;
    (javascriptGenerator as any).INFINITE_LOOP_TRAP = '__loopTrap();\n';

    const body = javascriptGenerator.workspaceToCode(ws);

    (javascriptGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;

    const header = [
      `(function(){`,
      `  var __deadline = (new Date()).getTime() + ${TIMEOUT_MS};`,
      `  function __loopTrap(){`,
      `    if ((new Date()).getTime() > __deadline) {`,
      `      throw new Error('実行を中断しました（無限ループ/タイムアウトの可能性）');`,
      `    }`,
      `  }`,
      `  function __S(fn){`,
      `    var v; try { v = fn(); } catch(e){ v = ""; }`,
      `    return (v == null) ? "" : String(v);`,
      `  }`,
      `  function __N(fn){`,
      `    var v; try { v = fn(); } catch(e){ v = 0; }`,
      `    v = (v == null ? 0 : +v);`,
      `    return isNaN(v) ? 0 : v;`,
      `  }`,
      ``
    ].join('\n');

    const footer = '\n})();\n';
    return header + body + footer;
} else if(lang === 'python') {
    const prevTrap = (pythonGenerator as any).INFINITE_LOOP_TRAP;
    (pythonGenerator as any).INFINITE_LOOP_TRAP = '_loop_guard()\n';

    const body = pythonGenerator.workspaceToCode(ws);

    (pythonGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;

    const header = [
      `import time`,
      `__deadline = time.time() + (${TIMEOUT_MS} / 1000.0)`,
      `def _loop_guard():`,
      `    if time.time() > __deadline:`,
      `        raise KeyboardInterrupt('実行を中断しました（無限ループ/タイムアウトの可能性）')`,
      `def __S(fn):`,
      `    try:`,
      `        v = fn()`,
      `    except NameError:`,
      `        v = ''`,
      `    return '' if v is None else str(v)`,
      ``,
      `def __N(fn):`,
      `    try:`,
      `        v = fn()`,
      `    except NameError:`,
      `        v = 0`,
      `    if v is None:`,
      `        return 0.0`,
      `    try:`,
      `        x = float(v)`,
      `    except Exception:`,
      `        x = 0.0`,
      `    return x`,
      ``,
    ].join('\n');

    return header + body;
  } else {
    const prevTrap = (phpGenerator as any).INFINITE_LOOP_TRAP;
    (phpGenerator as any).INFINITE_LOOP_TRAP = '__loopTrap();\n';

    const body = phpGenerator.workspaceToCode(ws);

    (phpGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;

    const header = [
      `<?php`,
      `$__deadline = microtime(true) + (${TIMEOUT_MS} / 1000.0);`,
      `function __loopTrap(){`,
      `  global $__deadline;`,
      `  if (microtime(true) > $__deadline) {`,
      `    throw new Exception('実行を中断しました（無限ループ/タイムアウトの可能性）');`,
      `  }`,
      `}`,
      `function __S($v){`,
      `  return ($v === null) ? "" : strval($v);`,
      `}`,
      `function __N($v){`,
      `  if ($v === null) return 0;`,
      `  $x = floatval($v);`,
      `  return is_nan($x) ? 0 : $x;`,
      `}`,
      ``,
    ].join('\n');

    const normalizedBody = /^\s*<\?php\b/i.test(body)
      ? body.replace(/^\s*<\?php\b/i, '')
      : body;

    return header + normalizedBody;
  }
}

// 表示用: ガード無しの素の生成コード（「コード生成」タブで見せる用）
function generateRaw(
  ws: Blockly.WorkspaceSvg,
  lang: BlocklyLang
): string {
  if (lang === 'javascript') {
    const prevTrap = (javascriptGenerator as any).INFINITE_LOOP_TRAP;
    (javascriptGenerator as any).INFINITE_LOOP_TRAP = null; // 無効化
    const body = javascriptGenerator.workspaceToCode(ws);
    (javascriptGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;
    return body;
  } else if(lang === 'python') {
    const prevTrap = (pythonGenerator as any).INFINITE_LOOP_TRAP;
    (pythonGenerator as any).INFINITE_LOOP_TRAP = null; // 無効化
    const body = pythonGenerator.workspaceToCode(ws);
    (pythonGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;
    return body;
  } else {
    const prevTrap = (phpGenerator as any).INFINITE_LOOP_TRAP;
    (phpGenerator as any).INFINITE_LOOP_TRAP = null;
    const body = phpGenerator.workspaceToCode(ws);
    (phpGenerator as any).INFINITE_LOOP_TRAP = prevTrap ?? null;
    return /^\s*<\?php\b/i.test(body) ? body : `<?php\n` + body;
  }
}

let _patchedMathNumberProperty = false;

function patchMathNumberPropertyColor() {
  if (_patchedMathNumberProperty) return;

  const B: any = Blockly as any;
  const def = B?.Blocks?.["math_number_property"];
  if (!def?.init) {
    console.warn("[Blockly] math_number_property not found");
    return;
  }

  const originalInit = def.init;
  def.init = function () {
    originalInit.call(this);

    this.setStyle?.("logic_blocks");
    this.setColour?.("#FF8B94");
  };

  _patchedMathNumberProperty = true;
}

let _patchedText_isEmpty = false;

function patchText_isEmptyColor() {
  if (_patchedText_isEmpty) return;

  const B: any = Blockly as any;
  const def = B?.Blocks?.["text_isEmpty"];
  if (!def?.init) {
    console.warn("[Blockly] text_isEmpty not found");
    return;
  }

  const originalInit = def.init;
  def.init = function () {
    originalInit.call(this);

    this.setStyle?.("logic_blocks");
    this.setColour?.("#FF8B94");
  };

  _patchedText_isEmpty = true;
}

/* ────────────────────────────────────────
  コンポーネント
──────────────────────────────────────── */
const BlocklyComponent = forwardRef<BlocklyComponentHandle, Props>(
  ({ language, onLanguageChange }, ref) => {
    const { jpTextMode } = useSettings();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);

    const [viewMode, setViewMode] = useState<'blockly' | 'code'>('blockly');
    const [generatedCode, setGeneratedCode] = useState('');

    const hideEditors = () => {
      try {
        const B: any = Blockly as any;
        if (typeof B.hideChaff === 'function') B.hideChaff();
        if (B.WidgetDiv?.hide) B.WidgetDiv.hide();
        if (B.DropDownDiv?.hide) B.DropDownDiv.hide();
        if (B.DropDownDiv?.hideWithoutAnimation) B.DropDownDiv.hideWithoutAnimation();
        (document.activeElement as HTMLElement | null)?.blur?.();
        window.getSelection()?.removeAllRanges?.();
      } catch {}
    };

    const mode: JpTextMode = jpTextMode;

    /* -------- 初期化（inject は 1 回だけ） -------- */
    useEffect(() => {
      if (!containerRef.current || wsRef.current) return;

      Blockly.setLocale(BlocklyMsgJa.default || BlocklyMsgJa);
      // 子供向け（ひらがな）文言に一部上書き
      mode === "hiragana" &&
      applyKidsLocale();

      patchMathNumberPropertyColor();
      patchText_isEmptyColor();

      const workspace = Blockly.inject(containerRef.current, {
        toolbox: buildToolboxKids(jpTextMode) as any,
        theme: KidTheme,
        renderer: 'zelos',
        grid: { spacing: 20, length: 3, colour: '#eee', snap: true },
        zoom: { controls: true, wheel: false, startScale: 1 },
        move: { scrollbars: true, wheel: true, drag: true },
        trashcan: true,
      });
      wsRef.current = workspace;

      // Ctrl+ホイールでズーム
      const wheelH = (e: WheelEvent) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        workspace.zoomCenter(e.deltaY > 0 ? -1 : 1);
      };
      containerRef.current.addEventListener('wheel', wheelH, { passive: false });

      // リサイズ対応
      const ro = new ResizeObserver(() => Blockly.svgResize(workspace));
      ro.observe(containerRef.current);

      return () => {
        containerRef.current?.removeEventListener('wheel', wheelH);
        ro.disconnect();
        hideEditors();
        try { workspace.dispose(); } catch {}
        wsRef.current = null;
      };
    }, [jpTextMode]);

    /* -------- 親のサイズ変更に追従 -------- */
    useEffect(() => {
      if (!containerRef.current || !wsRef.current) return;
      const resizeElement = containerRef.current.parentElement;
      if (!resizeElement) return;
      const resizeFn = new ResizeObserver(() => { Blockly.svgResize(wsRef.current!); });
      resizeFn.observe(resizeElement);
      return () => resizeFn.disconnect();
    }, []);

    /* -------- コード生成（表示用はガード無し） -------- */
    const handleGenerateCode = () => {
      if (!wsRef.current) return;
      hideEditors();
      const code = generateRaw(wsRef.current, language);
      setGeneratedCode(code);
      setViewMode('code');
      onLanguageChange?.(language);
    };

    /* -------- 外部公開（実行はガード付き） -------- */
    useImperativeHandle(ref, () => ({
      reset() {
        wsRef.current?.clear();
        setGeneratedCode('');
      },
      resize() {
        if (wsRef.current) {
          Blockly.svgResize(wsRef.current);
        }
      },
      getCode(lang = 'javascript') {
        if (!wsRef.current) return '';
        return generateWithLoopTrap(wsRef.current, lang);
      },
      workspace: wsRef.current,
    }));

    /* -------- JSX -------- */
    return (
      <div className="w-full h-full flex flex-col">
        {/* タブ + 言語セレクト + コード生成 */}
        <div className="flex border-b bg-gray-100">
          <button
            onClick={() => {
              hideEditors();
              setViewMode(viewMode === 'blockly' ? 'code' : 'blockly');
            }}
            className={`px-4 py-2 ${viewMode === 'code' ? 'bg-white border-t border-l border-r font-bold' : ''}`}
          >
            {viewMode === 'blockly' ? '生成コード' : 'ビジュアルエディタに戻る'}
          </button>
          <div className="flex-1" />
          {viewMode === 'blockly' && (
            <select
              value={language}
              onChange={(e) =>
                onLanguageChange?.(e.target.value as 'javascript' | 'python')
              }
              className="border px-2 py-1 my-1 mr-2"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="php">PHP</option>
            </select>
          )}
          <button onClick={handleGenerateCode} className="btn m-1">
            コード生成
          </button>
        </div>

        {/* 本体 */}
        <div className="flex-1 overflow-auto">
          {/* Blockly SVG */}
          <div
            ref={containerRef}
            style={{
              display: viewMode === 'blockly' ? 'block' : 'none',
              height: '100%',
              width: '100%',
            }}
          />
          {/* 生成コード */}
          {viewMode === 'code' && (
            <pre className="bg-gray-100 p-4 whitespace-pre-wrap text-sm h-full overflow-auto">
            {generatedCode || 'まだコードが生成されていません'}
            </pre>
          )}
        </div>
      </div>
    );
  },
);

export default BlocklyComponent;