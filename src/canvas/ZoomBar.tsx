import { Grid2X2, Minus, Plus, Scan } from 'lucide-react'
import { MapIcon } from './chromeIcons'
import { MiniMap, useReactFlow, useStore } from '@xyflow/react'
import type { CNode } from '../store/canvas'

/** 悬停在按钮上方浮出的名字（同左侧工具条的说明，只是朝上） */
const Tip = ({ label }: { label: string }) => <span className="zb-tip" role="presentation">{label}</span>

/**
 * 左下缩放条 —— 和左侧工具条同一套语言（全圆角条、圆按钮、同一块面），尺寸收一档：48 高、36 的按钮。
 * 地图（开关小地图）· 整理（网格吸附）｜ − 百分比 +（点百分比回到 100%）。
 */
export default function ZoomBar({ snap, onSnap, map, onMap }: { snap: boolean; onSnap: () => void; map: boolean; onMap: () => void }) {
  const { zoomIn, zoomOut, zoomTo } = useReactFlow()
  const zoom = useStore((s) => s.transform[2])
  return (
    <div className="zoombar">
      <button aria-pressed={map} className={map ? 'on' : ''} aria-label="小地图" onClick={onMap}><MapIcon size={18} /><Tip label={map ? '收起地图' : '地图'} /></button>
      <button aria-pressed={snap} className={snap ? 'on' : ''} aria-label="网格吸附" onClick={onSnap}><Grid2X2 size={17} strokeWidth={1.7} /><Tip label={snap ? '关闭整理' : '整理（网格吸附）'} /></button>
      <i className="sep" />
      <button aria-label="缩小" onClick={() => zoomOut({ duration: 200 })}><Minus size={17} strokeWidth={1.7} /><Tip label="缩小" /></button>
      <button className="pct" aria-label="回到 100%" onClick={() => zoomTo(1, { duration: 200 })}>{Math.round(zoom * 100)}%<Tip label="回到 100%" /></button>
      <button aria-label="放大" onClick={() => zoomIn({ duration: 200 })}><Plus size={17} strokeWidth={1.7} /><Tip label="放大" /></button>
    </div>
  )
}

/** 小地图：浮在缩放条正上方，可拖动 / 点击定位；右上角一颗「适应画面」 */
export function CanvasMap() {
  const { fitView } = useReactFlow()
  return (
    <div className="cv-map">
      <MiniMap<CNode> className="cv-map-inner" style={{ width: 206, height: 126 }} pannable zoomable position="bottom-left" ariaLabel="画布小地图"
        nodeColor={(n) => (n.type === 'group' ? 'rgba(255,255,255,.07)' : n.type === 'text' ? '#3a3a40' : '#4a5052')}
        nodeStrokeColor={(n) => (n.selected ? '#5eead4' : 'transparent')} nodeStrokeWidth={3} nodeBorderRadius={6}
        maskColor="rgba(9,9,11,.74)"
        bgColor="#2a2a2c" />
      <button className="cv-map-fit" aria-label="适应画面" title="适应画面" onClick={() => fitView({ padding: 0.2, duration: 300 })}><Scan size={14} /></button>
    </div>
  )
}
