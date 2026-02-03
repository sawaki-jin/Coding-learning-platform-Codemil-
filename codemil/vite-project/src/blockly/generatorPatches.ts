import { javascriptGenerator, Order as JsOrder } from 'blockly/javascript';
import { pythonGenerator,     Order as PyOrder } from 'blockly/python';
import { phpGenerator,        Order as PhpOrder } from 'blockly/php';

/* ---------- text_join ---------- */
// JS
javascriptGenerator.forBlock['text_join'] = function (block: any) {
    const n = block.itemCount_ || 0;
    if (n === 0) return ["''", JsOrder.NONE];
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
        const arg = javascriptGenerator.valueToCode(block, 'ADD' + i, JsOrder.NONE) || "''";
        parts.push(`__S(function(){return ${arg};})`);
    }
    return [parts.join(' + '), JsOrder.ADDITION];
};

// Python
pythonGenerator.forBlock['text_join'] = function (block: any) {
    const n = block.itemCount_ || 0;
    if (n === 0) return ['""', PyOrder.NONE];
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
        const arg = pythonGenerator.valueToCode(block, 'ADD' + i, PyOrder.NONE) || '""';
        parts.push(`__S(lambda: ${arg})`);
    }
    return [parts.join(' + '), PyOrder.ADDITIVE];
};

// PHP
phpGenerator.forBlock['text_join'] = function (block: any) {
    const n = block.itemCount_ || 0;
    if (n === 0) return ["''", PhpOrder.NONE];
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
        const arg = phpGenerator.valueToCode(block, 'ADD' + i, PhpOrder.NONE) || "''";
        parts.push(`__S(${arg})`);
    }
    return [parts.join(' . '), PhpOrder.NONE];
};

/* ---------- math_arithmetic ---------- */
// JS
javascriptGenerator.forBlock['math_arithmetic'] = function (block: any) {
    const OP = block.getFieldValue('OP');
    const a = javascriptGenerator.valueToCode(block, 'A', JsOrder.NONE) || '0';
    const b = javascriptGenerator.valueToCode(block, 'B', JsOrder.NONE) || '0';
    if (OP === 'POWER') {
        return [`Math.pow(__N(function(){return ${a};}), __N(function(){return ${b};}))`, JsOrder.FUNCTION_CALL];
    }
    const map: Record<string, [string, number]> = {
        ADD:       [' + ', JsOrder.ADDITION],
        MINUS:     [' - ', JsOrder.SUBTRACTION],
        MULTIPLY:  [' * ', JsOrder.MULTIPLICATION],
        DIVIDE:    [' / ', JsOrder.DIVISION],
    };
    const [sym, order] = map[OP] ?? map.ADD;
    return [`(__N(function(){return ${a};})${sym}__N(function(){return ${b};}))`, order];
};

// Python
pythonGenerator.forBlock['math_arithmetic'] = function (block: any) {
    const OP = block.getFieldValue('OP');
    const a = pythonGenerator.valueToCode(block, 'A', PyOrder.NONE) || '0';
    const b = pythonGenerator.valueToCode(block, 'B', PyOrder.NONE) || '0';
    if (OP === 'POWER') {
        return [`(__N(lambda: ${a}) ** __N(lambda: ${b}))`, PyOrder.EXPONENTIATION];
    }
    const map: Record<string, [string, number]> = {
        ADD:       [' + ', PyOrder.ADDITIVE],
        MINUS:     [' - ', PyOrder.ADDITIVE],
        MULTIPLY:  [' * ', PyOrder.MULTIPLICATIVE],
        DIVIDE:    [' / ', PyOrder.MULTIPLICATIVE],
    };
    const [sym, order] = map[OP] ?? map.ADD;
    return [`(__N(lambda: ${a})${sym}__N(lambda: ${b}))`, order];
};

// PHP
phpGenerator.forBlock['math_arithmetic'] = function (block: any) {
    const OP = block.getFieldValue('OP');
    const a = phpGenerator.valueToCode(block, 'A', PhpOrder.NONE) || '0';
    const b = phpGenerator.valueToCode(block, 'B', PhpOrder.NONE) || '0';

    if (OP === 'POWER') {
        return [`pow(__N(${a}), __N(${b}))`, PhpOrder.NONE];
    }
    const map: Record<string, string> = {
        ADD: ' + ',
        MINUS: ' - ',
        MULTIPLY: ' * ',
        DIVIDE: ' / ',
    };
    const sym = map[OP] ?? map.ADD;
    return [`(__N(${a})${sym}__N(${b}))`, PhpOrder.NONE];
};