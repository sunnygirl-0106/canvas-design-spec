import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Handle, Position } from '@xyflow/react'
import { AudioLines, Image, Plus, Type, Video } from 'lucide-react'
import { useCanvas, type NodeKind } from '../store/canvas'

const KIND_ICON = { text: Type, image: Image, video: Video, audio: AudioLines, group: Image }

/** 节点左右那枚 ⊕：一圈向外荡的波纹 + 一枚圆。拖出去 = 连线；原地点一下 = 右侧新建同类节点并连上 */
function PlusPort({ onSpawn }: { onSpawn?: () => void }) {
  const down = useRef({ x: 0, y: 0 })
  return (
    <div className="h-plus"
      onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY } }}
      onClick={(e) => {
        if (!onSpawn || Math.abs(e.clientX - down.current.x) + Math.abs(e.clientY - down.current.y) > 6) return
        e.stopPropagation()
        onSpawn()
      }}>
      <i className="h-plus-wave" />
      <span className="h-plus-btn"><Plus size={14} strokeWidth={1.9} /></span>
    </div>
  )
}

/** 双击可改的节点名 */
export function NodeName({ id, name }: { id: string; name: string }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const commit = () => {
    setEditing(false)
    const v = draft.trim()
    if (v && v !== name) { const c = useCanvas.getState(); c.snapshot(); c.updateNode(id, { name: v }) }
  }
  return editing ? (
    <span className="nd-name">
      <input autoFocus value={draft} className="nodrag" aria-label="节点名称"
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false) }} />
    </span>
  ) : (
    <span className="nd-name" title="双击重命名" onDoubleClick={() => { setDraft(name); setEditing(true) }}>{name}</span>
  )
}

interface Props {
  id: string
  kind: NodeKind
  name: string
  selected: boolean
  /** 标题栏右侧（比如「编辑中」） */
  action?: ReactNode
  /** 自定义标题行（文本节点用圆点 + T） */
  head?: ReactNode
  bodyClass?: string
  bodyStyle?: CSSProperties
  ratio?: number
  children: ReactNode
  /** 节点外挂的浮层（工具栏 / 生成面板，都用 React Flow 的 NodeToolbar） */
  extras?: ReactNode
  /** 左侧要不要可接入的端口 */
  target?: boolean
}

/** 通用节点外壳：外置标题行 + 节点体 + 左右 ⊕ + 选中 / 悬浮态 */
export default function NodeShell({ id, kind, name, selected, action, head, bodyClass, bodyStyle, ratio, children, extras, target = true }: Props) {
  const Icon = KIND_ICON[kind]
  const hover = useCanvas((s) => s.hover)
  const setHover = useCanvas((s) => s.setHover)
  const linked = useCanvas((s) => !!s.hover && s.hover !== id && s.edges.some((e) => (e.source === s.hover && e.target === id) || (e.target === s.hover && e.source === id)))
  const hl = hover === id

  return (
    <div data-kind={kind} className={'nd' + (selected ? ' sel' : '') + (hl ? ' hl' : '') + (linked ? ' linked' : '')}>
      {head ?? (
        <div className="nd-head">
          <span className="nd-label"><span className="ic"><Icon size={13} /></span><NodeName id={id} name={name} /></span>
          {action && <span className="act">{action}</span>}
        </div>
      )}
      <div className={'nd-body' + (bodyClass ? ` ${bodyClass}` : '')}
        style={{ ...(ratio ? { aspectRatio: ratio } : null), ...bodyStyle }}
        onMouseEnter={() => setHover(id)} onMouseLeave={() => { if (useCanvas.getState().hover === id) setHover(null) }}>
        {children}
      </div>
      {target && (
        <Handle type="target" position={Position.Left} id="in" isConnectableStart={false}>
          <PlusPort />
        </Handle>
      )}
      <Handle type="source" position={Position.Right} id="out">
        <PlusPort onSpawn={() => useCanvas.getState().spawnDownstream(id)} />
      </Handle>
      {extras}
    </div>
  )
}
