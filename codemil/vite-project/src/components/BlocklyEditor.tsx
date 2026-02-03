// components/BlocklyEditor.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Editor } from '@monaco-editor/react';
import * as Blockly from 'blockly';
import { applyKidsLocale } from '../blockly/localeJaKids';
import { javascriptGenerator } from 'blockly/javascript';
import { pythonGenerator } from 'blockly/python';
import 'blockly/blocks';

type Props = {
    defaultLanguage?: 'javascript' | 'python';
};

const BlocklyEditor: React.FC<Props> = ({ defaultLanguage = 'javascript' }) => {
    const [mode, setMode] = useState<'blockly' | 'editor'>('blockly');
    const [language, setLanguage] = useState<'javascript' | 'python'>(defaultLanguage);
    const [code, setCode] = useState('');
    const blocklyDiv = useRef<HTMLDivElement>(null);
    const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);

    useEffect(() => {
        if (blocklyDiv.current) {
        // 子供向けロケール（ひらがな表記）を適用
        applyKidsLocale();
        workspaceRef.current = Blockly.inject(blocklyDiv.current, {
            toolbox: `
            <xml>
                <block type="controls_if"></block>
                <block type="logic_compare"></block>
                <block type="math_number"></block>
                <block type="math_arithmetic"></block>
                <block type="text"></block>
                <block type="text_print"></block>
            </xml>
            `,
        });
        }
    }, []);

    const generateCode = () => {
        if (!workspaceRef.current) return;
        const workspace = workspaceRef.current;
        const generated =
        language === 'javascript'
            ? javascriptGenerator.workspaceToCode(workspace)
            : pythonGenerator.workspaceToCode(workspace);
        setCode(generated);
    };

    return (
        <div>
        <div style={{ marginBottom: '0.5rem' }}>
            <button onClick={() => setMode('blockly')}>Blockly</button>
            <button onClick={() => setMode('editor')}>エディタ</button>
            <select value={language} onChange={(e) => setLanguage(e.target.value as 'javascript' | 'python')}>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            </select>
            {mode === 'blockly' && <button onClick={generateCode}>コード生成</button>}
        </div>

        {mode === 'blockly' && <div ref={blocklyDiv} style={{ height: '400px', width: '100%' }} />}
        {mode === 'editor' && (
            <Editor
            height="400px"
            defaultLanguage={language}
            value={code}
            onChange={(value) => setCode(value || '')}
            />
        )}

        <pre>{code}</pre>
        </div>
    );
};

export default BlocklyEditor;