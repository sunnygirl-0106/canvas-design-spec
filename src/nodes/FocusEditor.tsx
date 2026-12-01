import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { BoxSelect, Brush, Pause, Play, Trash2, Undo2 } from 'lucide-react'
import type { NodeData } from '../store/canvas'
import { useDraft, useGenerator, type Draft } from '../store/generator'

const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, '0')}`
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

interface Box { x: number; y: number; w: number; h: number }

/**
 * 视频局部编辑的专注态（Figma 06「局部编辑 · 画面标记 + 指定片段」）。
 * 只做交互外观：框选 / 画笔在画面上圈出区域，指定片段开关 + 时间轴拖区间；不做真实编辑。
 */
export default function FocusEditor({ id, data }: { id: string; data: NodeData }) {
  const draft = useDraft(id)
  const patch = (p: Partial<Draft>) => useGenerator.getState().patch(id, p)
  const dur = data.dur ?? 5
  const [r0, r1] = draft.range
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [box, setBox] = useState<Box | null>({ x: 0.42, y: 0.5, w: 0.2, h: 0.24 })
  const [strokes, setStrokes] = useState<string[]>([])
  const drag = useRef<{ x: number; y: number } | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  const local = (e: RPointerEvent) => {
    const r = stage.current!.getBoundingClientRect()
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }
  }
  const down = (e: RPointerEvent) => {
    e.stopPropagation()
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    const p = local(e)
    drag.current = p
    if (draft.brush === 'box') setBox({ x: p.x, y: p.y, w: 0, h: 0 })
    else setStrokes((s) => [...s, `M${p.x * 100} ${p.y * 100}`])
  }
  const move = (e: RPointerEvent) => {
    if (!drag.current) return
    const p = local(e), o = drag.current
    if (draft.brush === 'box') setBox({ x: Math.min(o.x, p.x), y: Math.min(o.y, p.y), w: Math.abs(p.x - o.x), h: Math.abs(p.y - o.y) })
    else setStrokes((s) => [...s.slice(0, -1), `${s.at(-1)} L${p.x * 100} ${p.y * 100}`])
  }
  const up = () => { drag.current = null; setBox((b) => (b && b.w < 0.02 ? null : b)) }

  const dragHandle = (which: 0 | 1) => (e: RPointerEvent) => {
    e.stopPropagation()
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const onMove = (ev: PointerEvent) => {
      const r = track.current!.getBoundingClientRect()
      const v = clamp((ev.clientX - r.left) / r.width)
      const [a, b] = useGenerator.getState().get(id).range
      patch({ range: which === 0 ? [Math.min(v, b - 0.1), b] : [a, Math.max(v, a + 0.1)] })
    }
    const onUp = () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp) }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
  }

  const toggle = () => {
    const v = video.current
    if (!v) return
    if (v.paused) { void v.play().catch(() => {}); setPlaying(true) } else { v.pause(); setPlaying(false) }
  }

  return (
    <div className="fe nodrag nowheel">
      <div className={'fe-stage brush-' + draft.brush} ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <video ref={video} src={data.src} poster={data.poster} muted loop playsInline
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} />
        <svg className="fe-ink" viewBox="0 0 100 100" preserveAspectRatio="none">
          {strokes.map((d, i) => <path key={i} d={d} />)}
        </svg>
        {box && (
          <div className="fe-box" style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}>
            <b>1</b>
          </div>
        )}
        {(box || strokes.length > 0) && (
          <div className="fe-mini" onPointerDown={(e) => e.stopPropagation()}>
            <button title="撤销一笔" aria-label="撤销一笔" onClick={() => (strokes.length ? setStrokes((s) => s.slice(0, -1)) : setBox(null))}><Undo2 size={11} /></button>
            <button title="清除标记" aria-label="清除标记" onClick={() => { setBox(null); setStrokes([]) }}><Trash2 size={11} /></button>
          </div>
        )}
        <div className="fe-play" onPointerDown={(e) => e.stopPropagation()}>
          <button aria-label={playing ? '暂停' : '播放'} onClick={toggle}>{playing ? <Pause size={11} /> : <Play size={11} />}</button>
          <span>{fmt(t)} / {fmt(dur)}</span>
          <i><b style={{ width: `${(t / dur) * 100}%` }} /></i>
        </div>
      </div>

      <div className="fe-ctl">
        <div className="fe-seg" role="radiogroup" aria-label="标记方式">
          <button role="radio" aria-checked={draft.brush === 'box'} className={draft.brush === 'box' ? 'on' : ''} onClick={() => patch({ brush: 'box' })}><BoxSelect size={12} />框选</button>
          <button role="radio" aria-checked={draft.brush === 'pen'} className={draft.brush === 'pen' ? 'on' : ''} onClick={() => patch({ brush: 'pen' })}><Brush size={12} />画笔</button>
        </div>
        <label className="fe-switch">
          <input type="checkbox" checked={draft.segment} onChange={(e) => patch({ segment: e.target.checked })} />
          <i />指定片段
        </label>
        <span className="fe-range">{draft.segment ? `${fmt(r0 * dur)} – ${fmt(r1 * dur)}` : `全片 ${dur}s`}</span>
      </div>

      {draft.segment && (
        <div className="fe-tl">
          <header><span>{fmt(r0 * dur)} <em>→</em> {fmt(r1 * dur)}</span><small>{Math.round((r1 - r0) * dur)}s</small></header>
          <div className="fe-ruler">{Array.from({ length: Math.floor(dur) + 1 }, (_, i) => <span key={i} style={{ left: `${(i / dur) * 100}%` }}>{i}s</span>)}</div>
          <div className="fe-track" ref={track}>
            <div className="fe-frames">{Array.from({ length: 12 }, (_, i) => <img key={i} src={data.poster} alt="" draggable={false} />)}</div>
            <i className="fe-dim" style={{ left: 0, width: `${r0 * 100}%` }} />
            <i className="fe-dim" style={{ left: `${r1 * 100}%`, right: 0 }} />
            <div className="fe-sel" style={{ left: `${r0 * 100}%`, width: `${(r1 - r0) * 100}%` }}>
              <span className="fe-h l" onPointerDown={dragHandle(0)} />
              <span className="fe-h r" onPointerDown={dragHandle(1)} />
            </div>
            <i className="fe-head" style={{ left: `${(t / dur) * 100}%` }} />
          </div>
          <div className="fe-pins"><b style={{ left: `${(2 / dur) * 100}%` }}>1</b></div>
        </div>
      )}
    </div>
  )
}
