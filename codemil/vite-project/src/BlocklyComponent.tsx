import React, { useRef, useEffect } from 'react';
import 'blockly/blocks';
import 'blockly/javascript';
import './blockly/customBlock';
import * as BlocklyMsgJa from 'blockly/msg/ja';
import {Blockly,javascriptGenerator} from "./blockly/blocklyInstance";
import Interpreter from 'js-interpreter';

interface BlocklyComponentProps {
  // 親コンポーネントから渡される、DBから取得した text_input の値
  textInput1: string | null;
  answer1: string | null;
}

const BlocklyComponent: React.FC<BlocklyComponentProps> = ({ textInput1,answer1 }) => {
  const blocklyDiv = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const outputRef = useRef<string[]>([]);

  useEffect(() => {
    if (blocklyDiv.current) {
      Blockly.setLocale(BlocklyMsgJa.default || BlocklyMsgJa);
      const workspace = Blockly.inject(blocklyDiv.current, {
        toolbox: `<xml>
                    <category name="制御" colour="210">
                      <block type="controls_if"></block>
                      <block type="logic_compare"></block>
                      <block type="logic_operation"></block>
                      <block type="logic_negate"></block>
                      <block type="logic_boolean"></block>
                      <block type="logic_null"></block>
                    </category>
                    <category name="ループ" colour="120">
                      <block type="controls_repeat_ext"></block>
                      <block type="controls_whileUntil"></block>
                      <block type="controls_for"></block>
                      <block type="controls_forEach"></block>
                      <block type="controls_flow_statements"></block>
                    </category>
                    <category name="数字" colour="230">
                      <block type="math_number"></block>
                      <block type="math_arithmetic"></block>
                      <block type="math_number_property"></block>
                      <block type="math_round"></block>
                      <block type="math_on_list"></block>
                      <block type="math_modulo"></block>
                      <block type="math_random_int"></block>
                    </category>
                    <category name="テキスト" colour="160">
                      <block type="text"></block>
                      <block type="text_db_input"></block>
                      <block type="text_input"></block>
                      <block type="text_join"></block>
                      <block type="text_append"></block>
                      <block type="text_length"></block>
                      <block type="text_isEmpty"></block>
                      <block type="text_indexOf"></block>
                      <block type="text_charAt"></block>
                      <block type="text_getSubstring"></block>
                      <block type="text_count"></block>
                      <block type="text_replace"></block>
                      <block type="text_reverse"></block>
                      <block type="text_print"></block>
                    </category>
                    <category name="配列" colour="260">
                      <block type="lists_create_with"></block>
                      <block type="lists_length"></block>
                      <block type="lists_isEmpty"></block>
                      <block type="lists_indexOf"></block>
                      <block type="lists_getIndex"></block>
                      <block type="lists_setIndex"></block>
                      <block type="lists_sort"></block>
                      <block type="lists_reverse"></block>
                    </category>
                    <category name="変数" colour="330" custom="VARIABLE"></category>
                    <category name="関数" colour="290" custom="PROCEDURE"></category>
                  </xml>`,
      });

      workspaceRef.current = workspace;

      return () => workspace.dispose();
    }
  }, []);

  const initFunc = (interpreter: Interpreter, globalObject: any) => {
    interpreter.setProperty(globalObject, 'alert', interpreter.createNativeFunction((text: string) => {
      outputRef.current.push(text);
      console.log(text);
      if (text == answer1) {
        alert("正解です！");
      } else {
        alert("違います！");
      }
    }));
    interpreter.setProperty(globalObject, 'console', interpreter.createNativeFunction((...args: any[]) => {
      const output = args.join(' ');
      outputRef.current.push(output);
      console.log(`console: ${output}`);
    }));

    interpreter.setProperty(
      globalObject,
      'prompt',
      interpreter.createNativeFunction((message: string) => {
        const result = window.prompt(message);
        return result;
      })
    );

    interpreter.setProperty(
      globalObject,
      'getTextInput1',
      interpreter.createNativeFunction(() => {
        // textInput1 が null の場合の対処
        return textInput1 ?? 'No DB data';
      })
    );

    interpreter.setProperty(
      globalObject,
      'getAnswer1',
      interpreter.createNativeFunction(() => {
        return answer1 ?? '';
      })
    );
  };

  const generateCode = () => {
    if (workspaceRef.current) {
      const code = javascriptGenerator.workspaceToCode(workspaceRef.current);
      console.log(code); // 生成されたコードをコンソールに出力
      // alert(code); //
      try {
        outputRef.current = [];
        const myInterpreter = new Interpreter(code, initFunc);
        myInterpreter.run(); // JSInterpreterを使用して生成されたコードを実行
        // console.log('Captured Output:', outputRef.current);
      } catch (e) {
        console.error('コードの実行中にエラーが発生しました:', e);
      }
    }
  };

  return (
    <div>
      <div
        ref={blocklyDiv}
        style={{ height: '480px', width: '600px' }}
      ></div>
      <button onClick={generateCode}>コード生成</button>
    </div>
  );
};

export default BlocklyComponent;
