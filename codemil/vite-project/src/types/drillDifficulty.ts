// 難易度ごとの色定義と型
export type DrillDifficulty = 'easy' | 'normal' | 'hard';

// 難易度マップにyellow（ふつう）を追加
export const difficultyColorMap = {
  easy: {
    main: 'green',
    bg: 'bg-green-50',
    modalBg: 'bg-white',
    modalBorder: 'border-green-400',
    modalText: 'text-green-700',
    button: 'bg-green-500 text-white border-green-700 hover:bg-green-600',
  },
  normal: {
    main: 'yellow',
    bg: 'bg-yellow-50',
    modalBg: 'bg-white',
    modalBorder: 'border-yellow-400',
    modalText: 'text-yellow-700',
    button: 'bg-yellow-400 text-white border-yellow-700 hover:bg-yellow-500',
  },
  hard: {
    main: 'red',
    bg: 'bg-red-50',
    modalBg: 'bg-white',
    modalBorder: 'border-red-400',
    modalText: 'text-red-700',
    button: 'bg-red-500 text-white border-red-700 hover:bg-red-600',
  },
} as const;
