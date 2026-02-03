import { useEffect, useRef, useState } from 'react';

type Corner = 'br'|'bl'|'tr'|'tl';
const SIZE = 72;
const GAP  = 12;
const AVOID_SELECTORS = ['.blocklyTrash', '.blocklyZoom', '[data-avoid-fab="true"]'];

function clamp(v:number, min:number, max:number){ return Math.min(Math.max(v, min), max); }
function idealPos(corner: Corner){
    const right  = window.innerWidth  - GAP;
    const bottom = window.innerHeight - GAP;
    switch(corner){
        case 'br': return {x: right - SIZE, y: bottom - SIZE};
        case 'bl': return {x: GAP,          y: bottom - SIZE};
        case 'tr': return {x: right - SIZE, y: GAP};
        case 'tl': return {x: GAP,          y: GAP};
    }
}
function getTrashRect(): DOMRect | null {
    for(const sel of AVOID_SELECTORS){
        const el = document.querySelector(sel) as HTMLElement | null;
        if(el){
        try { return el.getBoundingClientRect(); } catch {}
        }
    }
    return null;
}
function nearTrash(): {x:number; y:number} {
    const r = getTrashRect();
    if(!r) return idealPos('br');
    let x = r.left - SIZE - GAP;
    if(x < GAP) x = r.right + GAP;
    let y = r.top + (r.height - SIZE)/2;
    x = clamp(x, GAP, window.innerWidth  - SIZE - GAP);
    y = clamp(y, GAP, window.innerHeight - SIZE - GAP);
    return {x, y};
}

export default function MemoFab({
    onClick,
    label='メモ',
}:{ onClick: () => void; label?: string }){
    const [pinned, setPinned] = useState<boolean>(() => localStorage.getItem('memoFab.pinned')==='true');
    const [pos, setPos] = useState<{x:number;y:number}>(() => {
        const saved = localStorage.getItem('memoFab.pos');
        if(saved){ try { return JSON.parse(saved) } catch{} }
        return nearTrash();
    });

    // 追従系
    useEffect(() => {
        if(!pinned){ setPos(nearTrash()); }
        const onResize = () => { if(!pinned) setPos(nearTrash()); };
        window.addEventListener('resize', onResize);
        const mo = new MutationObserver(() => { if(!pinned) setPos(nearTrash()); });
        mo.observe(document.body, {childList:true, subtree:true});
        return () => { window.removeEventListener('resize', onResize); mo.disconnect(); };
    }, [pinned]);

    // 保存
    useEffect(() => { localStorage.setItem('memoFab.pos', JSON.stringify(pos)); }, [pos]);
    useEffect(() => { localStorage.setItem('memoFab.pinned', String(pinned)); }, [pinned]);

    // beforeunload（名称を add/remove で完全一致）
    useEffect(() => {
        const onBeforeUnload = () => {
        localStorage.setItem('memoFab.pos', JSON.stringify(pos));
        localStorage.setItem('memoFab.pinned', String(pinned));
        };
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [pos, pinned]);

    // ドラッグ
    const dragging   = useRef(false);
    const dragOff    = useRef<{dx:number;dy:number}>({dx:0, dy:0});
    const dragMoved  = useRef(false);
    const THRESHOLD  = 4;

    const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
        dragging.current = true;
        dragMoved.current = false;
        dragOff.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
        if(!dragging.current) return;
        const nx = clamp(e.clientX - dragOff.current.dx, GAP, window.innerWidth  - SIZE - GAP);
        const ny = clamp(e.clientY - dragOff.current.dy, GAP, window.innerHeight - SIZE - GAP);
        if (Math.abs(nx - pos.x) > THRESHOLD || Math.abs(ny - pos.y) > THRESHOLD) {
        dragMoved.current = true;
        }
        setPos({x:nx, y:ny});
    };
    const onPointerUp = () => {
        if(!dragging.current) return;
        dragging.current = false;
        setPinned(true);
        if (dragMoved.current) {
        setTimeout(() => { dragMoved.current = false; }, 150);
        }
    };

    // クリック（誤クリック抑止）
    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        if (dragMoved.current) { e.preventDefault(); e.stopPropagation(); return; }
        onClick();
    };

    const onDoubleClick = () => { setPinned(false); setPos(nearTrash()); };

    const style: React.CSSProperties = {
        position:'fixed', left: pos.x, top: pos.y,
        width: SIZE, height: SIZE, borderRadius: 20,
        border: '1px solid rgba(255,255,255,.35)',
        background: 'linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,.25))',
        backdropFilter: 'blur(10px) saturate(140%)',
        WebkitBackdropFilter: 'blur(10px) saturate(140%)',
        boxShadow:'0 8px 28px rgba(0,0,0,.25)',
        display:'flex', alignItems:'center', justifyContent:'center',
        cursor:'grab', userSelect:'none', zIndex: 9000
    };

    return (
        <button
        aria-label={label}
        title={pinned ? `${label}（ドラッグで移動／ダブルクリックでゴミ箱横に戻す）`
                        : `${label}（追従中：ダブルクリックで追従解除）`}
        onClick={handleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={onDoubleClick}
        style={style}
        >
        <svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  strokeWidth="2"  strokeLinecap="round"  strokeLinejoin="round"  className="icon icon-tabler icons-tabler-outline icon-tabler-brush">
            <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
            <path d="M3 21v-4a4 4 0 1 1 4 4h-4" />
            <path d="M21 3a16 16 0 0 0 -12.8 10.2" />
            <path d="M21 3a16 16 0 0 1 -10.2 12.8" />
            <path d="M10.6 9a9 9 0 0 1 4.4 4.4" />
        </svg>
        </button>
    );
}