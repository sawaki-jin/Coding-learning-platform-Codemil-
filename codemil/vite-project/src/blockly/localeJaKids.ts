import * as Blockly from 'blockly';

/**
 * Apply kid-friendly Japanese (hiragana) labels to standard Blockly blocks.
 * This overrides a subset of `Blockly.Msg` keys that are visible in blocks.
 * Extend as needed.
 */
export function applyKidsLocale(): void {
  // 条件（if）
  Blockly.Msg.CONTROLS_IF_MSG_IF = 'もし';
  Blockly.Msg.CONTROLS_IF_MSG_ELSE = 'そうでなければ';
  Blockly.Msg.CONTROLS_IF_MSG_THEN = 'なら';
  Blockly.Msg.CONTROLS_IF_TOOLTIP_1 = 'もし じょうけん が ほんとう なら、ないよう を する。';

  // くりかえし
  Blockly.Msg.CONTROLS_REPEAT_TITLE = 'くりかえし %1 かい';
  Blockly.Msg.CONTROLS_REPEAT_INPUT_DO = 'する';
  Blockly.Msg.CONTROLS_WHILEUNTIL_OPERATOR_WHILE = '〜の あいだ';
  Blockly.Msg.CONTROLS_WHILEUNTIL_OPERATOR_UNTIL = '〜まで';

  // くらべる（ロジック）
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_EQ = 'ふたつ が おなじ なら ほんとう。';
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_NEQ = 'ふたつ が ちがう なら ほんとう。';
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_LT = 'ひだり が みぎ より ちいさい なら ほんとう。';
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_LTE = 'ひだり が みぎ より ちいさい か おなじ なら ほんとう。';
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_GT = 'ひだり が みぎ より おおきい なら ほんとう。';
  Blockly.Msg.LOGIC_COMPARE_TOOLTIP_GTE = 'ひだり が みぎ より おおきい か おなじ なら ほんとう。';
  Blockly.Msg.LOGIC_BOOLEAN_TRUE = 'はい';
  Blockly.Msg.LOGIC_BOOLEAN_FALSE = 'いいえ';

  // けいさん（四則）
  Blockly.Msg.MATH_ARITHMETIC_TOOLTIP_ADD = 'たしざん：ふたつの かず を たす。';
  Blockly.Msg.MATH_ARITHMETIC_TOOLTIP_SUB = 'ひきざん：ふたつの かず を ひく。';
  Blockly.Msg.MATH_ARITHMETIC_TOOLTIP_MULT = 'かけざん：ふたつの かず を かける。';
  Blockly.Msg.MATH_ARITHMETIC_TOOLTIP_DIV = 'わりざん：ふたつの かず を わる。';

  // ことば / みせる
  Blockly.Msg.TEXT_PRINT_TITLE = 'みせる %1';
  Blockly.Msg.TEXT_JOIN_TITLE_CREATEWITH = 'ことば を つなぐ';

  // いれもの（変数）
  Blockly.Msg.VARIABLES_DEFAULT_NAME = 'もの';
  Blockly.Msg.VARIABLES_SET = 'いれもの %1 を %2 に する';
  Blockly.Msg.VARIABLES_GET = 'いれもの %1';

  // りすと（配列）
  Blockly.Msg.LISTS_CREATE_WITH_INPUT_WITH = 'こうもく';
  Blockly.Msg.LISTS_LENGTH_TITLE = 'りすと の ながさ';

  // かんすう（手続き）
  Blockly.Msg.PROCEDURES_DEFNORETURN_TITLE = 'かんすう';
  Blockly.Msg.PROCEDURES_DEFNORETURN_DO = 'する';
}
