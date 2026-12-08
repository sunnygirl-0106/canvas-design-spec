import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { AudioLines, Pause, Play, Upload } from 'lucide-react'
import { useCanvas, type CNode } from '../store/canvas'
import { useUi } from '../store/ui'
import GeneratorPanel from '../generator/GeneratorPanel'
import NodeShell from './NodeShell'

export const AUDIO_ACCEPT = 'audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/aac,.mp3,.wav,.ogg,.aac'
const MAX_MB = 100
const BARS = 54

/** 按节点 id 出一条固定的波形（同一个节点每次渲染都一样） */
function waveOf(seed: string) {
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return Array.from({ length: BARS }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0
    const env = Math.sin((i / (BARS - 1)) * Math.PI) * 0.55 + 0.35
    return Math.max(0.12, Math.min(1, env * (0.45 + (h % 1000) / 1000 * 0.75)))
  })
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** 读本地音频文件：校验格式 / 大小，拿到时长后填进节点 */
export function loadAudioFile(id: string, f: File) {
  const ui = useUi.getState()
  if (!/\.(mp3|wav|ogg|aac)$/i.test(f.name) && !/^audio\/(mpeg|wav|x-wav|ogg|aac)$/.test(f.type)) {
    ui.showToast('只支持 MP3 / WAV / OGG / AAC 格式', undefined, 2400); return
  }
  if (f.size > MAX_MB * 1024 * 1024) { ui.showToast(`音频不能超过 ${MAX_MB}MB`, undefined, 2400); return }
  const src = URL.createObjectURL(f)
  const a = new Audio()
  a.preload = 'metadata'
  a.onloadedmetadata = () => {
    const c = useCanvas.getState()
    c.snapshot()
    c.updateNode(id, { src, dur: +a.duration.toFixed(1), status: 'ready', label: undefined, name: f.name.replace(/\.\w+$/, '') })
  }
  a.onerror = () => ui.showToast('这个音频文件读不出来，换一个试试', undefined, 2400)
  a.src = src
}

/** 播放：有真实地址用 <audio>；演示生成的结果没有文件，就按时长走一遍进度 */
function usePlayer(src: string | undefined, dur: number) {
  const ref = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const start = performance.now() - t * 1000
    const tick = () => {
      const now = ref.current && src ? ref.current.currentTime : (performance.now() - start) / 1000
      if (now >= dur) { setPlaying(false); setT(0); return }
      setT(now)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, src, dur])
  const toggle = () => {
    if (src) {
      ref.current ??= new Audio(src)
      if (playing) ref.current.pause()
      else void ref.current.play().catch(() => setPlaying(false))
    }
    setPlaying(!playing)
  }
  useEffect(() => () => ref.current?.pause(), [])
  return { playing, t, toggle }
}

/**
 * 音频节点：照 Figma 02 的节点规范（中性灰、圆角 8、白 8% 细描边、空态中间一枚 50px 小方块图标），
 * 标题行右侧是上传；空 → 图标 + 「未上传音频」+ 格式说明；有音频 → 播放键 + 波形 + 时长。
 * 选中出下方语音合成面板。
 */
function AudioNode({ id, data, selected }: NodeProps<CNode>) {
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)
  const file = useRef<HTMLInputElement>(null)
  const ready = data.status === 'ready' && !!data.dur
  const dur = data.dur ?? 0
  const wave = useMemo(() => waveOf(id), [id])
  const { playing, t, toggle } = usePlayer(data.src, dur)
  const done = dur ? t / dur : 0

  return (
    <NodeShell id={id} kind="audio" name={data.name} selected={!!selected} bodyClass={'au-card' + (ready ? '' : ' empty')}
      action={
        <button className="au-up nodrag" title="上传音频" aria-label="上传音频" onClick={(e) => { e.stopPropagation(); file.current?.click() }}>
          <Upload size={14} />
        </button>
      }
      extras={
        <NodeToolbar isVisible={!!selected && solo} position={Position.Bottom} offset={28}>
          <GeneratorPanel id={id} kind="audio" />
        </NodeToolbar>
      }
    >
      {ready ? (
        <div className="au-player">
          <button className="au-play nodrag" aria-label={playing ? '暂停' : '播放'} onClick={(e) => { e.stopPropagation(); toggle() }}>
            {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          </button>
          <div className="au-wave" aria-hidden>
            {wave.map((v, i) => <i key={i} className={i / BARS < done ? 'on' : ''} style={{ height: `${v * 100}%` }} />)}
          </div>
          <span className="au-time">{playing || t ? `${fmt(t)} / ` : ''}{fmt(dur)}</span>
          {data.label && <span className="nd-wm">{data.label}</span>}
        </div>
      ) : (
        <div className="au-empty">
          <span className="nd-ph"><AudioLines size={20} /></span>
          <b>未上传音频</b>
          <small>MP3 / WAV / OGG / AAC，最大 {MAX_MB}MB</small>
        </div>
      )}
      {data.status === 'generating' && <div className="nd-busy"><span className="spin" />正在合成语音…</div>}
      <input ref={file} type="file" accept={AUDIO_ACCEPT} hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) loadAudioFile(id, f); e.target.value = '' }} />
    </NodeShell>
  )
}
export default memo(AudioNode)
