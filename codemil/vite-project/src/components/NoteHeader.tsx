import { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { MemoView } from './NotePadComponent';

export default function NoteHeader({
  current,
  onSelect,
}: {
  current: MemoView;
  onSelect: (v: MemoView) => void;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  const dropdown = open && btnRef.current
    ? createPortal(
        <Dropdown
          anchor={btnRef.current}
          current={current}
          onClose={() => setOpen(false)}
          onSelect={onSelect}
        />,
        document.body,
      )
    : null;

  return (
    <>
      <header
        style={{
          display:'flex', justifyContent:'space-between', alignItems:'center',
          height:50, padding:'0 16px',
          background:'linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,.20))',
          borderBottom:'1px solid rgba(0,0,0,.06)',
          backdropFilter:'blur(10px) saturate(140%)',
          WebkitBackdropFilter:'blur(10px) saturate(140%)',
          color:'#111',
        }}
      >
        <strong>メモ/ペイント</strong>
        <button ref={btnRef} style={{ padding:'6px 12px', cursor:'pointer' }} onClick={() => setOpen(o => !o)}>
          メモ ▾
        </button>
      </header>
      {dropdown}
    </>
  );
}

function Dropdown({
  anchor, current, onClose, onSelect,
}: {
  anchor: HTMLElement;
  current: MemoView;
  onClose: () => void;
  onSelect: (v: MemoView) => void;
}) {
  const rect = anchor.getBoundingClientRect();
  const style: React.CSSProperties = {
    position:'fixed',
    left: rect.right - 140,
    top:  rect.bottom + 4,
    width:140,
    background:'#fff',
    border:'1px solid #ccc',
    boxShadow:'0 2px 10px rgba(0,0,0,.15)',
    borderRadius:4,
    zIndex: 2147483647,
  };
  return (
    <div style={style} onMouseLeave={onClose}>
      {['text','paint'].map(type => (
        <div
          key={type}
          style={{ padding:'8px 12px', cursor:'pointer' }}
          onClick={() => { if (current !== type) onSelect(type as MemoView); onClose(); }}
        >
          {type === 'text' ? 'テキストメモ' : 'ペイントメモ'}
        </div>
      ))}
    </div>
  );
}