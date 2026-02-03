// blockly/customBlock.ts
import * as Blockly from 'blockly';
import { javascriptGenerator, JsOrder, pythonGenerator, PyOrder, phpGenerator, PhpOrder, } from './blocklyInstance';

/* ───────── ブロック宣言 ───────── */

Blockly.Blocks['text_db_input'] = {
    init: function () {
        this.appendDummyInput().appendField('値を取得する');
        this.setOutput(true, null);
        this.setColour(160);
        this.setTooltip('問題から値を取得する');
        this.setHelpUrl('');
    },
};

javascriptGenerator.forBlock['text_print'] = function (block, generator) {
    const msg = generator.valueToCode(block, 'TEXT', JsOrder.NONE) || "''";
    return `console.log(${msg});\n`;
};

phpGenerator.forBlock['text_print'] = function (block: any, generator: any) {
    const msg = generator.valueToCode(block, 'TEXT', PhpOrder.NONE) || "''";
    return `echo ${msg} . PHP_EOL;\n`;
};

// JavaScript
javascriptGenerator.forBlock['text_db_input'] = () => {
    const code = `(function(){var _v=input();return isNaN(_v)?_v:Number(_v);})()`;
    return [code, JsOrder.NONE];
};

// Python
pythonGenerator.forBlock['text_db_input'] = () => {
    const code = `(lambda _s=input(): int(_s) if str(_s).replace('.', '', 1).isdigit() else _s)()`;
    return [code, PyOrder.ATOMIC];
};

// PHP
phpGenerator.forBlock['text_db_input'] = () => {
    const code = `((function(){ $__v = input(); return is_numeric($__v) ? (0 + $__v) : $__v; })())`;
    return [code, PhpOrder.NONE];
};