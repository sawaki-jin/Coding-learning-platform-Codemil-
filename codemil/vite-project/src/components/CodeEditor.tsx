import React, { useRef, useEffect } from 'react';
import { Editor } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { runCode } from './runCode';

interface Props {
  language: 'javascript' | 'python';
  stdin: string | null;
  code: string;
  onChange: (src: string) => void;
  isVisible?: boolean; // 追加
}

const CodeEditor: React.FC<Props> = ({ language, stdin, code, onChange, isVisible }) => {
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
      () => runCode(language, ed.getValue(), stdin),
    );
  }, [language, stdin]);

  useEffect(() => {
    if (!isVisible) return;
    const ed = editorRef.current;
    if (!ed) return;
    requestAnimationFrame(() => {
      try {
        (monaco.editor as any).remeasureFonts?.();
      } catch {}
      ed.updateOptions({});
      ed.layout();
    });
  }, [isVisible, language]);

  return (
    <Editor
      key={language}
      height="100%"
      defaultLanguage={language}
      language={language}
      value={code}
      onMount={(ed) => {
        editorRef.current = ed;
        requestAnimationFrame(() => {
          try { (monaco.editor as any).remeasureFonts?.(); } catch {}
          ed.layout();
        });
      }}
      onChange={(v) => onChange(v || '')}
      options={{
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        fontLigatures: false,
        letterSpacing: 0,
        fontSize: 20,
        lineHeight: 25,
        disableMonospaceOptimizations: false,
      }}
    />
  );
};

export default CodeEditor;