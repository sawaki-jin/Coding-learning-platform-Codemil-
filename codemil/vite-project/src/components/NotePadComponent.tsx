import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/* 型エクスポート */
export type MemoView = 'none' | 'text' | 'paint'

const MIN_W = 360
const MIN_H = 260
const PAD   = 12
const MARGIN = 8

const clamp = (v:number, lo:number, hi:number) => Math.min(Math.max(v, lo), hi)

function clampPos(pos:{x:number;y:number}, size:{w:number;h:number}){
  const maxX = Math.max(MARGIN, window.innerWidth  - size.w - MARGIN)
  const maxY = Math.max(MARGIN, window.innerHeight - size.h - MARGIN)
  return { x: clamp(pos.x, MARGIN, maxX), y: clamp(pos.y, MARGIN, maxY) }
}
function clampSize(size:{w:number;h:number}, pos:{x:number;y:number}){
  const maxW = Math.max(MIN_W, window.innerWidth  - pos.x - MARGIN)
  const maxH = Math.max(MIN_H, window.innerHeight - pos.y - MARGIN)
  return { w: clamp(size.w, MIN_W, maxW), h: clamp(size.h, MIN_H, maxH) }
}

export default function NotePad({ view, setView }: { view: MemoView; setView:(v:MemoView)=>void }) {
  /* ───────── タブ（テキスト/ペイント）保存 ───────── */
  const [tab, setTabState] = useState<'text'|'paint'>(() => (localStorage.getItem('memo.tab') as 'text'|'paint'|null) ?? 'text')
  const setTab = (t:'text'|'paint') => { setTabState(t); localStorage.setItem('memo.tab', t) }

  const prevView = useRef(view)
  useEffect(() => {
    if (prevView.current === 'none' && view !== 'none') {
      const saved = localStorage.getItem('memo.tab') as 'text'|'paint'|null
      if (saved) setTabState(saved)
    }
    prevView.current = view
  }, [view])

  /* ───────── 位置/サイズ 保存&復元 ───────── */
  const [pos, setPos] = useState(() => {
    let initial = { x: Math.max(24, window.innerWidth - 560), y: 80 }
    try {
      const p = JSON.parse(localStorage.getItem('memo.pos')||'')
      if (p) initial = { x: p.x ?? initial.x, y: p.y ?? initial.y }
    } catch {}
    return clampPos(initial, { w: 520, h: 360 })
  })
  const [size, setSize] = useState(() => {
    let initial = { w: 520, h: 360 }
    try {
      const s = JSON.parse(localStorage.getItem('memo.size')||'')
      if (s) initial = { w: s.w ?? initial.w, h: s.h ?? initial.h }
    } catch {}
    return clampSize({ w: Math.max(MIN_W, initial.w), h: Math.max(MIN_H, initial.h) }, pos)
  })
  useEffect(() => { localStorage.setItem('memo.pos',  JSON.stringify(pos)) }, [pos])
  useEffect(() => { localStorage.setItem('memo.size', JSON.stringify(size)) }, [size])

  useEffect(() => {
    const onResize = () => {
      setSize(s => clampSize(s, pos))
      setPos(p => clampPos(p, size))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [pos.x, pos.y, size.w, size.h])

  // ドラッグで移動
  const dragOff = useRef({dx:0, dy:0})
  const onDragStart = (e: React.PointerEvent) => {
    dragOff.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }
    const mv = (ev: PointerEvent) => {
      const desired = { x: ev.clientX - dragOff.current.dx, y: ev.clientY - dragOff.current.dy }
      setPos(clampPos(desired, size))
    }
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', mv)
    window.addEventListener('pointerup', up)
  }

  // 実寸監視
  const rootRef = useRef<HTMLDivElement>(null)
  const commitRectAsSize = () => {
    if (!rootRef.current) return
    const r = rootRef.current.getBoundingClientRect()
    const next = clampSize({ w: Math.max(MIN_W, Math.round(r.width)), h: Math.max(MIN_H, Math.round(r.height)) }, pos)
    if (next.w !== size.w || next.h !== size.h) {
      setSize(next)
      localStorage.setItem('memo.size', JSON.stringify(next))
    }
    setPos(p => clampPos(p, next))
  }
  useEffect(() => {
    if (view === 'none' || !rootRef.current) return
    const ro = new ResizeObserver(commitRectAsSize)
    ro.observe(rootRef.current)
    const onMouseUp = () => commitRectAsSize()
    const onResize  = () => commitRectAsSize()
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('resize', onResize)
    commitRectAsSize()
    return () => { ro.disconnect(); window.removeEventListener('mouseup', onMouseUp); window.removeEventListener('resize', onResize) }
  }, [view, pos.x, pos.y])

  /* ───────── テキスト ───────── */
  const [memo, setMemo] = useState(() => localStorage.getItem('memo') ?? '')
  useEffect(() => localStorage.setItem('memo', memo), [memo])

  /* ───────── ペイント（HiDPI＋ペン/消しゴム） ───────── */
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const paintBoxRef = useRef<HTMLDivElement>(null)
  const drawing     = useRef(false)
  const lastPosRef  = useRef<{x:number;y:number}|null>(null)
  const dprRef      = useRef(Math.max(1, window.devicePixelRatio || 1))

  // ツール状態（NotePad.tsx風のセグメントで切替）
  type Tool = 'pen' | 'eraser'
  const [tool, setTool] = useState<Tool>(() => (localStorage.getItem('sketch.tool') as Tool) || 'pen')
  const [penSize, setPenSize] = useState<number>(() => Number(localStorage.getItem('sketch.penSize') ?? 2))
  const [eraserSize, setEraserSize] = useState<number>(() => Number(localStorage.getItem('sketch.eraserSize') ?? 18))
  useEffect(() => localStorage.setItem('sketch.tool', tool), [tool])
  useEffect(() => localStorage.setItem('sketch.penSize', String(penSize)), [penSize])
  useEffect(() => localStorage.setItem('sketch.eraserSize', String(eraserSize)), [eraserSize])

  // Canvasセットアップ
  const setupCanvas = (cssW:number, cssH:number, prev?:HTMLCanvasElement, opts?:{forceClear?:boolean}) => {
    const c = canvasRef.current!
    const dpr = dprRef.current = Math.max(1, window.devicePixelRatio || 1)
    const targetW = Math.max(1, Math.round(cssW * dpr))
    const targetH = Math.max(1, Math.round(cssH * dpr))
    const sizeChanged = (c.width !== targetW || c.height !== targetH)
    if (sizeChanged) { c.width = targetW; c.height = targetH; c.style.width = `${cssW}px`; c.style.height = `${cssH}px` }
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (sizeChanged || opts?.forceClear) ctx.clearRect(0, 0, cssW, cssH)
    if (prev && sizeChanged) { const prevCssW = prev.width/dpr, prevCssH = prev.height/dpr; ctx.drawImage(prev, 0, 0, prevCssW, prevCssH) }
  }
  const resizeCanvasToBox = () => {
    if (!paintBoxRef.current || !canvasRef.current) return
    const box = paintBoxRef.current.getBoundingClientRect()
    const cssW = Math.max(100, Math.round(box.width))
    const cssH = Math.max(80,  Math.round(box.height))
    const prev = document.createElement('canvas')
    prev.width  = canvasRef.current.width
    prev.height = canvasRef.current.height
    prev.getContext('2d')!.drawImage(canvasRef.current, 0, 0)
    setupCanvas(cssW, cssH, (prev.width && prev.height) ? prev : undefined)
  }
  useEffect(() => {
    if (!paintBoxRef.current) return
    const ro = new ResizeObserver(resizeCanvasToBox)
    ro.observe(paintBoxRef.current)
    return () => ro.disconnect()
  }, [])

  const getPosOnCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const eraseDot = (x:number, y:number, radius:number) => {
    const ctx = canvasRef.current!.getContext('2d')!
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI*2)
    ctx.fill()
    ctx.restore()
  }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawing.current = true
    const p = getPosOnCanvas(e)
    lastPosRef.current = p
    const ctx = canvasRef.current!.getContext('2d')!
    if (tool === 'pen') {
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineWidth = penSize; ctx.lineCap = 'round'; ctx.lineJoin='round'; ctx.strokeStyle = '#111'
      ctx.beginPath(); ctx.moveTo(p.x, p.y)
    } else {
      eraseDot(p.x, p.y, eraserSize/2)
    }
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const p = getPosOnCanvas(e)
    const ctx = canvasRef.current!.getContext('2d')!
    const last = lastPosRef.current
    if (tool === 'pen') {
      ctx.lineTo(p.x, p.y); ctx.stroke()
    } else {
      const r = eraserSize/2
      eraseDot(p.x, p.y, r)
      if (last) {
        const dx = p.x - last.x, dy = p.y - last.y
        const dist = Math.hypot(dx, dy)
        const step = r * 0.9
        if (dist > step) {
          const steps = Math.floor(dist/step)
          for (let i=1;i<steps;i++){ const t=i/steps; eraseDot(last.x+dx*t, last.y+dy*t, r) }
        }
      }
    }
    lastPosRef.current = p
  }
  const up = () => {
    if (!drawing.current) return
    drawing.current = false
    lastPosRef.current = null
    localStorage.setItem('sketch', canvasRef.current!.toDataURL('image/png'))
  }
  const clearCv = () => {
    const box  = paintBoxRef.current!.getBoundingClientRect()
    const cssW = Math.max(100, Math.round(box.width))
    const cssH = Math.max(80,  Math.round(box.height))
    setupCanvas(cssW, cssH, undefined, { forceClear:true })
    localStorage.removeItem('sketch')
  }

  // 初期セット&復元
  useLayoutEffect(() => {
    if (view === 'none' || tab !== 'paint') return
    let raf = 0
    const run = () => {
      if (!paintBoxRef.current) return
      const box = paintBoxRef.current.getBoundingClientRect()
      const cssW = Math.max(100, Math.round(box.width))
      const cssH = Math.max(80,  Math.round(box.height))
      setupCanvas(cssW, cssH)
      const saved = localStorage.getItem('sketch')
      if (saved) {
        const img = new Image()
        img.onload = () => {
          const ctx = canvasRef.current!.getContext('2d')!
          ctx.clearRect(0,0,cssW,cssH)
          ctx.drawImage(img, 0, 0, cssW, cssH)
        }
        img.src = saved
      }
    }
    raf = requestAnimationFrame(() => requestAnimationFrame(run))
    return () => cancelAnimationFrame(raf)
  }, [view, tab, size.w, size.h])

  if (view === 'none') return null

  // 外枠
  const style: React.CSSProperties = {
    position:'fixed',
    left: clampPos(pos, size).x,
    top:  clampPos(pos, size).y,
    width: clampSize(size, pos).w,
    height: clampSize(size, pos).h,
    minWidth: MIN_W, minHeight: MIN_H,
    boxSizing:'border-box',
    resize:'both', overflow:'hidden',
    borderRadius: 16,
    border: '1px solid rgba(255,255,255,.35)',
    background: 'linear-gradient(180deg, rgba(255,255,255,.60), rgba(255,255,255,.35))',
    backdropFilter:'blur(12px) saturate(140%)',
    WebkitBackdropFilter:'blur(12px) saturate(140%)',
    boxShadow:'0 20px 40px rgba(0,0,0,.25)',
    display:'flex', flexDirection:'column',
    zIndex: 2147483647,
  }

  return createPortal(
    <div ref={rootRef} style={style}>
      {/* ヘッダ（ドラッグで移動） */}
      <div
        onPointerDown={onDragStart}
        style={{
          height: 50, display:'flex', alignItems:'center', gap:12, justifyContent:'space-between',
          padding:'0 12px', cursor:'move',
          background:'linear-gradient(180deg, rgba(255,255,255,.45), rgba(255,255,255,.20))',
          borderBottom:'1px solid rgba(0,0,0,.06)', userSelect:'none'
        }}
      >
        <strong style={{cursor:'default'}}>メモ</strong>

        {/* NotePad.tsx風のセグメント: テキスト / ペイント */}
        <div className="ml-auto flex rounded-xl border overflow-hidden bg-white/60 backdrop-blur">
          <button
            onClick={(e)=>{e.stopPropagation(); setTab('text')}}
            className={`px-4 py-2 text-sm ${tab==='text' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
          >
            テキスト
          </button>
          <button
            onClick={(e)=>{e.stopPropagation(); setTab('paint')}}
            className={`px-4 py-2 text-sm ${tab==='paint' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
          >
            ペイント
          </button>
        </div>

        <button
          onClick={(e)=>{e.stopPropagation(); setView('none')}}
          title="閉じる（Esc）"
          className="ml-3 px-3 py-2 rounded-xl border bg-white/70 hover:bg-white"
          style={{cursor:'pointer'}}
        >
          ×
        </button>
      </div>

      {/* 本体 */}
      <div style={{flex:1, padding: PAD, overflow:'hidden'}}>
        {tab==='text' ? (
          <textarea
            value={memo}
            onChange={e=>setMemo(e.target.value)}
            placeholder="自由記述欄…"
            style={{
              width:'100%', height:'100%', resize:'none',
              border:'1px solid rgba(0,0,0,.08)', borderRadius:12,
              padding:12, outline:'none', background:'rgba(255,255,255,.82)'
            }}
          />
        ) : (
          <div style={{display:'flex', flexDirection:'column', height:'100%'}}>
            <div ref={paintBoxRef} style={{flex:1, minHeight:80}}>
              <canvas
                ref={canvasRef}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerLeave={up}
                style={{
                  width:'100%', height:'100%',
                  border:'1px solid rgba(0,0,0,.08)',
                  borderRadius:12, touchAction:'none', background:'#fff',
                  display:'block',
                  cursor: tool === 'pen' ? 'crosshair' : 'cell'
                }}
              />
            </div>

            {/* 下部ツールバー */}
            <div className="mt-2 flex items-center gap-8 h-10 flex-wrap">
              {/* NotePad.tsx風: ペン / 消しゴム セグメント */}
              <div className="flex rounded-xl border overflow-hidden bg-white/80">
                <button
                  onClick={()=>setTool('pen')}
                  title="P"
                  className={`px-4 py-2 text-sm ${tool==='pen' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                  ペン
                </button>
                <button
                  onClick={()=>setTool('eraser')}
                  title="E"
                  className={`px-4 py-2 text-sm ${tool==='eraser' ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}
                >
                  消しゴム
                </button>
              </div>

              {/* サイズコントロール */}
              {tool === 'pen' ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">太さ</span>
                  <input
                    type="range" min={1} max={60} value={penSize}
                    onChange={e=>setPenSize(Number(e.target.value))}
                    className="h-1 accent-blue-600"
                  />
                  <span className="w-10 text-right text-xs">{penSize}px</span>
                  <span className="text-xs text-slate-500 ml-1">推奨は2~4px</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">消し半径</span>
                  <input
                    type="range" min={4} max={120} value={eraserSize}
                    onChange={e=>setEraserSize(Number(e.target.value))}
                    className="h-1 accent-blue-600"
                  />
                  <span className="w-12 text-right text-xs">{(eraserSize/2)|0}px</span>
                </div>
              )}

              <div className="ml-auto" />
              <button onClick={clearCv} className="px-3 py-2 rounded-xl border bg-white/80 hover:bg-white">
                クリア
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}