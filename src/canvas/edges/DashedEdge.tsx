import { useEffect, useRef, useState } from 'react'
import { EdgeLabelRenderer, getBezierPath, Position, type EdgeProps } from '@xyflow/react'
import { Scissors } from 'lucide-react'
import { useCanvas } from '../../store/canvas'
import { useZk } from '../hooks'

/** ⊕ 方框边长（26）+ 离节点的缝（6）：线一路画到节点边，⊕ 压在线上 */
const PLUS_SPAN = 32

/**
 * 连线（沿用 demo-canvas 的做法）：青色渐变从来源的两成亮涨到落点满亮，虚线朝落点流动；
 * 悬浮到线上亮出剪刀断开；悬浮到上游节点时这条线点亮，其余变暗；
 * 目标节点带 via（比如「编辑视频」）时线中间说一句它是怎么长出来的。
 */
export default function DashedEdge(p: EdgeProps) {
  const { id, source, target, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected } = p
  const pad = PLUS_SPAN * useZk()
  const at = (x: number, pos: Position) => (pos === Position.Left ? x + pad : pos === Position.Right ? x - pad : x)
  const sx = at(sourceX, sourcePosition), tx = at(targetX, targetPosition)
  const [d, lx, ly] = getBezierPath({ sourceX: sx, sourceY, targetX: tx, targetY, sourcePosition, targetPosition })
  const hover = useCanvas((s) => s.hover)
  const op = useCanvas((s) => {
    const via = s.nodes.find((n) => n.id === target)?.data.via
    return via?.source === source ? via.op : null
  })
  const lit = hover === source || hover === target
  const dim = !!hover && !lit

  const [armed, setArmed] = useState(false)
  const off = useRef<ReturnType<typeof setTimeout>>()
  const enter = () => { clearTimeout(off.current); setArmed(true) }
  const leave = () => { off.current = setTimeout(() => setArmed(false), 160) }
  useEffect(() => () => clearTimeout(off.current), [])
  const gid = `eg-${id}`

  return (
    <>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={sx} y1={sourceY} x2={tx} y2={targetY}>
          <stop offset="0" style={{ stopColor: 'var(--teal)', stopOpacity: 0.2 }} />
          <stop offset=".5" style={{ stopColor: 'var(--teal)', stopOpacity: 0.62 }} />
          <stop offset="1" style={{ stopColor: 'var(--teal)', stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      <path className="rf-edgepath" d={d} fill="none" stroke={`url(#${gid})`}
        strokeWidth={selected ? 2.4 : 1.5} strokeLinecap="round"
        strokeDasharray={lit ? undefined : '12 9'}
        opacity={armed || lit ? 1 : dim ? 0.15 : 0.6} />
      {(lit || armed) && (
        <g className="edge-pulse" fill="none" stroke="#fff" strokeLinecap="round" pointerEvents="none">
          <path d={d} pathLength={100} strokeWidth={4} opacity={0.1} />
          <path d={d} pathLength={100} strokeWidth={1.5} opacity={0.55} />
        </g>
      )}
      <path d={d} fill="none" stroke="transparent" strokeWidth={14} className="react-flow__edge-interaction"
        onMouseEnter={enter} onMouseLeave={leave} />
      {op && !armed && (
        <EdgeLabelRenderer>
          <span className="edge-op" style={{ transform: `translate(-50%,-50%) translate(${lx}px,${ly - 14}px)` }}>{op}</span>
        </EdgeLabelRenderer>
      )}
      {armed && (
        <EdgeLabelRenderer>
          <button className="edge-cut nodrag nopan" title="断开连线" aria-label="断开连线"
            style={{ transform: `translate(-50%,-50%) translate(${lx}px,${ly}px)` }}
            onMouseEnter={enter} onMouseLeave={leave}
            onClick={(e) => { e.stopPropagation(); useCanvas.getState().disconnect(id) }}>
            <Scissors size={12} />
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
