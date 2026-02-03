import * as Blockly from 'blockly/core';

export const KidTheme = Blockly.Theme.defineTheme('KidTheme', {
    name: 'KidTheme',

    /** カテゴリーの色（パステル調） */
    categoryStyles: {
        logic_category:    { colour: '#FF8B94' },
        loop_category:     { colour: '#FDE38A' },
        math_category:     { colour: '#9EE09E' },
        text_category:     { colour: '#9EC9F5' },
        list_category:     { colour: '#C8B6FF' },
        variable_category: { colour: '#FFB572' },
        procedure_category:{ colour: '#FFB5E8' }
    },

    /** ブロックの既定スタイル（任意だが付けると統一感UP） */
    blockStyles: {
        logic_blocks:     { colourPrimary: '#FF8B94' },
        loop_blocks:      { colourPrimary: '#FDE38A' },
        math_blocks:      { colourPrimary: '#9EE09E' },
        text_blocks:      { colourPrimary: '#9EC9F5' },
        list_blocks:      { colourPrimary: '#C8B6FF' },
        variable_blocks:  { colourPrimary: '#FFB572' },
        procedure_blocks: { colourPrimary: '#FFB5E8' },
    },

    /** フォント */
    fontStyle: {
        family: `'Rounded Mplus 1c', 'Nunito', sans-serif`,
        weight: 'bold',
        size: 15
    },

    /** UI の細部カラー */
    componentStyles: {
        workspaceBackgroundColour: '#FFFDF7',
        toolboxBackgroundColour:   '#FFFFFF',
        flyoutBackgroundColour:    '#FFFFFF',
        flyoutOpacity:             1,
        scrollbarColour:           '#c5c7c7',
        scrollbarOpacity:          0.8
    },

    startHats: true
});