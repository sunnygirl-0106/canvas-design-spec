import { memo, useRef } from 'react'
import { NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { ArrowRightToLine, Download, Pencil, Sparkles, Video } from 'lucide-react'
import { useCanvas, type CNode } from '../store/canvas'
import { useGenerator } from '../store/generator'
import { notBuilt } from '../store/ui'
import GeneratorPanel from '../generator/GeneratorPanel'
import NodeShell from './NodeShell'
import FocusEditor from './FocusEditor'

/** 已有画面的视频节点上方那条小工具栏：编辑视频 / 延长视频 是真的会长出新节点，其余示意 */
function VideoToolbar({ id }: { id: string }) {
  const edit = () => {
    const c = useCanvas.getState()
    const src = c.nodes.find((n) => n.id === id)
    if (!src) return
    const n = c.spawnRight(id, 'video', {
      name: c.nextName('video').replace('视频节点', '编辑视频'),
      src: src.data.src, poster: src.data.poster, dur: src.data.dur, w: src.data.w, h: src.data.h,
      focus: 'edit', via: { source: id, op: '编辑视频' }, status: 'ready',
    })
    useGenerator.getState().patch(n, { mode: 'edit' })
  }
  const extend = () => {
    const c = useCanvas.getState()
    const n = c.spawnRight(id, 'video', { name: '生成节点 · 延长视频', via: { source: id, op: '延长视频' } })
    useGenerator.getState().patch(n, { mode: 'extend' })
  }
  return (
    <div className="vtool-ring nodrag">
      <div className="vtool" role="toolbar" aria-label="视频操作栏">
        <button onClick={edit}><Pencil size={14} />编辑视频</button>
        <button onClick={extend}><ArrowRightToLine size={14} />延长视频</button>
        <i className="itool-sep" />
        <button onClick={() => notBuilt('超清')}><Sparkles size={14} />超清</button>
        <button className="ic" title="下载" aria-label="下载" onClick={() => notBuilt('下载')}><Download size={14} /></button>
      </div>
    </div>
  )
}

/**
 * 视频节点：有画面 → 封面 + 悬停播放 +「AI生成」角标 + 时长；空 → 居中占位图标；
 * 专注态（focus=edit，Figma 06）→ 更宽的一块屏：画面标记 + 指定片段 + 时间轴。
 * 选中：空节点 / 专注态出下方视频生成面板，有画面的出上方小工具栏。
 */
function VideoNode({ id, data, selected }: NodeProps<CNode>) {
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)
  const ref = useRef<HTMLVideoElement>(null)
  const ready = data.status === 'ready' && !!data.src
  const focus = data.focus === 'edit' && ready
  const ratio = focus ? undefined : data.w && data.h ? data.w / data.h : 16 / 9

  return (
    <NodeShell id={id} kind="video" name={data.name} selected={!!selected} ratio={ratio} bodyClass={focus ? 'focus' : ''}
      action={focus ? <span className="nd-editing">编辑中</span> : undefined}
      extras={<>
        <NodeToolbar isVisible={!!selected && solo && ready && !focus} position={Position.Top} offset={34}>
          <VideoToolbar id={id} />
        </NodeToolbar>
        <NodeToolbar isVisible={!!selected && solo && (!ready || focus)} position={Position.Bottom} offset={28}>
          <GeneratorPanel id={id} kind="video" />
        </NodeToolbar>
      </>}
    >
      {focus ? (
        <FocusEditor id={id} data={data} />
      ) : data.src ? (
        <div className="nd-shot"
          onMouseEnter={() => { void ref.current?.play().catch(() => {}) }}
          onMouseLeave={() => { if (ref.current) { ref.current.pause(); ref.current.currentTime = 0 } }}>
          <video ref={ref} className="nd-img" src={data.src} poster={data.poster} muted loop playsInline preload="none" />
          {data.label && <span className="nd-wm">{data.label}</span>}
          {data.dur && <span className="nd-dur">{data.dur}s</span>}
        </div>
      ) : (
        <span className="nd-ph"><Video size={20} /></span>
      )}
      {data.status === 'generating' && <div className="nd-busy"><span className="spin" />视频生成中…</div>}
    </NodeShell>
  )
}
export default memo(VideoNode)
