/**
 * 首页工具箱跳进画布时的入场动效：19 个示例共用一张画布，用户点哪个都可能，
 * 所以落地时要明确告诉他「你现在看的是这一组」。
 *
 *   飞入  0      以目标组为中心拉远，镜头 1.1s 推到目标组，其余组压暗
 *   流光  落定后  两团柔光沿组边框缓缓走一圈，只照亮附近的边框线，同时一道很淡的斜光扫过整组
 *   标签  落定后  顶部胶囊「功能示例 | <工具图标> 工具名」，名字上扫过一道光
 *   收尾  +3.4s  全部淡出，压暗恢复；用户一拖 / 一缩放 / 一点击就提前收尾
 *
 * 画在 ViewportPortal 里（画布坐标），线宽都按 1/--z 换算，屏幕上始终一样粗。
 */
import { useEffect, useState } from 'react'
import { ViewportPortal } from '@xyflow/react'
import { Scissors, Undo2, type LucideIcon } from 'lucide-react'
import type { CNode } from '../store/canvas'
import { BASIC_ACTIONS, PANORAMA, toolByKey, type EntryKey } from '../data/tools'

export type SpotPhase = 'fly' | 'lock' | 'out'

const LOCK_MS = 3400
const OUT_MS = 700

/** 推进时间线：fly → lock（外部触发）→ out → 结束 */
export function useSpotTimeline(phase: SpotPhase | null, onDone: () => void, onOut: () => void) {
  useEffect(() => {
    if (phase === 'lock') { const t = setTimeout(onOut, LOCK_MS); return () => clearTimeout(t) }
    if (phase === 'out') { const t = setTimeout(onDone, OUT_MS); return () => clearTimeout(t) }
  }, [phase, onDone, onOut])
}

export const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** 胶囊上的图标沿用节点工具栏 / 工具箱里的同一个 */
const BASIC_ICONS: Record<string, LucideIcon> = { reverse: Undo2, cutout: Scissors }
const entryLabel = (key: EntryKey): { name: string; icon: LucideIcon } => {
  const tool = toolByKey(key)
  if (tool) return { name: tool.name, icon: tool.icon }
  if (key === PANORAMA.key) return { name: PANORAMA.name, icon: PANORAMA.icon }
  return { name: BASIC_ACTIONS.find((a) => a.key === key)?.name ?? key, icon: BASIC_ICONS[key] }
}

/** 组边框的圆角矩形路径（顺时针，从左上圆角之后开始），给 offset-path 用 */
const framePath = (w: number, h: number, r: number) =>
  `M${r},0 H${w - r} A${r},${r} 0 0 1 ${w},${r} V${h - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 0,${h - r} V${r} A${r},${r} 0 0 1 ${r},0 Z`

/** 组在画布上的框 + 流光，只在 lock / out 阶段出现 */
export function SpotFrame({ group, phase }: { group: CNode; phase: SpotPhase }) {
  if (phase === 'fly') return null
  const w = group.measured?.width ?? Number(group.style?.width ?? 0)
  const h = group.measured?.height ?? Number(group.style?.height ?? 0)
  return (
    <ViewportPortal>
      <div className={'spot spot-' + phase} aria-hidden
        style={{ transform: `translate(${group.position.x}px, ${group.position.y}px)`, width: w, height: h }}>
        <i className="spot-sheen" />
        {/* 流光：两团柔光沿边框路径走，边框线只在光团附近被照亮，两头自然衰减，没有硬边 */}
        <div className="spot-beams" style={{ ['--path' as string]: `path('${framePath(w, h, 10)}')` }}>
          <i className="spot-beam" /><i className="spot-beam b2" />
        </div>
        <div className="spot-bloom" style={{ ['--path' as string]: `path('${framePath(w, h, 10)}')` }}>
          <i className="spot-beam" /><i className="spot-beam b2" />
        </div>
      </div>
    </ViewportPortal>
  )
}

/** 顶部胶囊：告诉用户眼前这组是哪个功能的示例 */
export function SpotChip({ entry, phase }: { entry: EntryKey; phase: SpotPhase }) {
  const [shown, setShown] = useState(false)
  useEffect(() => { if (phase === 'lock') setShown(true) }, [phase])
  if (!shown) return null
  const { name, icon: Icon } = entryLabel(entry)
  return (
    <div className={'spot-chip' + (phase === 'out' ? ' out' : '')} role="status">
      <span className="spot-chip-k">功能示例</span>
      <i className="spot-chip-sep" />
      <span className="spot-chip-icon"><Icon size={14} strokeWidth={1.75} /></span>
      <b className="spot-chip-name">{name}</b>
    </div>
  )
}
