import React from 'react';
import clsx from 'clsx';

type Variant = 'logic' | 'text' | 'math' | 'control' | 'loop' | 'var' | 'list' | 'func';

const PALETTE: Record<Variant, { bg: string }> = {
    logic:   { bg: 'bg-[#FF8B94]' },
    text:    { bg: 'bg-[#9EC9F5]' },
    math:    { bg: 'bg-[#9EE09E]' },
    control: { bg: 'bg-[#FF8B94]' },
    loop:    { bg: 'bg-[#FDE38A]' },
    var:     { bg: 'bg-[#FFB572]' },
    list:    { bg: 'bg-[#C8B6FF]' },
    func:    { bg: 'bg-[#FFB5E8]' },
};

const makeHexPath = (point: number) => {
    const left = Math.max(0, Math.min(point, 0.49));
    const right = 1 - left;
    const L = (x: number) => `${(x * 100).toFixed(2)}%`;
    return `polygon(${L(left)} 0%, ${L(right)} 0%, 100% 50%, ${L(right)} 100%, ${L(left)} 100%, 0% 50%)`;
};

export function InlineBlock({
    children,
    variant = 'text',
    className,
    title,
    textColor = 'text-slate-800',
    stack = false,
    wrap = false,
}: {
    children: React.ReactNode;
    variant?: Variant;
    className?: string;
    title?: string;
    textColor?: string;
    stack?: boolean;
    wrap?: boolean;
}) {
    const c = PALETTE[variant];
    return (
        <span
        title={title}
        className={clsx(
            'inline-flex px-2 py-1 shadow-sm rounded-xl border border-black/20 text-[13px]',
            c.bg,
            textColor,
            stack ? 'flex-col items-start gap-1 align-top leading-tight'
                : 'items-center gap-2 align-baseline leading-none',
            wrap ? 'whitespace-normal break-words' : 'whitespace-nowrap',
            className
        )}
        role="img"
        aria-label={typeof title === 'string' ? title : undefined}
        >
        {children}
        </span>
    );
}

export function InlineSocket({ className }: { className?: string }) {
    return (
        <span
        aria-hidden
        className={clsx(
            'inline-block w-4 h-4 rounded-full align-middle bg-[#6D8AAD] border border-black/20',
            className
        )}
        />
    );
}

/* ───────── 横だけ伸びる六角形（コンテナ） ───────── */
export function InlineHex({
    children,
    className,
    width = 72,
    height = 28,
    bg = '#FF8B94',
    textColor = 'white',
    border = 'rgba(0,0,0,0.2)',
    borderWidth = 1,
    paddingX = 8,
    point = 0.42,
}: {
    children?: React.ReactNode;
    className?: string;
    width?: number;
    height?: number;
    bg?: string;
    textColor?: string;
    border?: string;
    borderWidth?: number;
    paddingX?: number;
    point?: number;
}) {
    const path = makeHexPath(point);
    return (
        <span
        className={clsx('inline-flex items-center justify-center align-middle relative', className)}
        style={{ width, height, lineHeight: 1 }}
        role="img"
        aria-label="hex"
        >
        <span className="absolute inset-0" style={{ background: border, clipPath: path, borderRadius: 4 }} />
        <span
            className="absolute"
            style={{
            top: borderWidth,
            right: borderWidth,
            bottom: borderWidth,
            left: borderWidth,
            background: bg,
            clipPath: path,
            borderRadius: 4,
            }}
        />
        <span className="relative z-10" style={{ color: textColor, paddingLeft: paddingX, paddingRight: paddingX }}>
            {children}
        </span>
        </span>
    );
}

/* ───────── 横だけ伸びる六角形（小ソケット） ───────── */
export function InlineHexSocket({
    className,
    width = 27,
    height = 18,
    fill = '#6D8AAD',
    border = 'rgba(0,0,0,0.2)',
    borderWidth = 1,
    point = 0.32,
}: {
    className?: string;
    width?: number;
    height?: number;
    fill?: string;
    border?: string;
    borderWidth?: number;
    point?: number;
}) {
    const path = makeHexPath(point);
    return (
        <span className={clsx('inline-block align-middle relative', className)} style={{ width, height }}>
        <span className="absolute inset-0" style={{ background: border, clipPath: path, borderRadius: 2 }} />
        <span
            className="absolute"
            style={{
            top: borderWidth,
            right: borderWidth,
            bottom: borderWidth,
            left: borderWidth,
            background: fill,
            clipPath: path,
            borderRadius: 2,
            }}
        />
        </span>
    );
}