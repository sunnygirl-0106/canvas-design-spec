import { memo } from 'react'
import { NodeResizer, NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { useCanvas, type CNode } from '../store/canvas'
import { NodeName } from './NodeShell'
import { mix, rgba } from './ColorToolbar'
import GroupToolbar from './GroupToolbar'

const BASE = '#222226'

/** 组名前的专属图标：四角取景框 + 中间两块叠放的小卡片，表示「框住的一组」 */
function GroupGlyph({ color }: { color: string }) {
  return (
    <svg className="grp-glyph" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1 4.2V2.6A1.6 1.6 0 0 1 2.6 1h1.6M9.8 1h1.6A1.6 1.6 0 0 1 13 2.6v1.6M13 9.8v1.6a1.6 1.6 0 0 1-1.6 1.6H9.8M4.2 13H2.6A1.6 1.6 0 0 1 1 11.4V9.8" />
      <rect x="4" y="4" width="4" height="4" rx="1" fill={color} stroke="none" />
      <rect x="6.3" y="6.3" width="3.7" height="3.7" rx="1" />
    </svg>
  )
}

/**
 * 分组 —— 照「文本节点打组-1b.html」的 1b 抬升面板：深色实心面板，组名外置在左上，
 * 选中显示四角方点（同时是缩放手柄）+ 正上方工具条（让开组名那一行，背景色 / 排列 / 整组执行 / 解组 / 批量下载）；
 * 着色只往底色里混 8%，边框跟着染。
 */
function GroupNode({ id, data, selected }: NodeProps<CNode>) {
  const c = data.color
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)
  const fill = c ? mix(c, BASE, 0.08) : BASE
  const border = c ? rgba(c, selected ? 0.4 : 0.16) : `rgba(255,255,255,${selected ? 0.18 : 0.072})`
  const corner = c ?? 'rgba(255,255,255,.63)'
  const handle = { width: 8, height: 8, borderRadius: 2, background: '#161618', border: `1.5px solid ${corner}` }

  return (
    <div className={'grp' + (selected ? ' sel' : '')} style={{ background: fill, borderColor: border }}>
      <NodeResizer isVisible={!!selected} minWidth={240} minHeight={160} handleStyle={handle} lineStyle={{ borderColor: 'transparent' }} />
      <div className="grp-name">
        <GroupGlyph color={c ?? '#8a8a90'} />
        <NodeName id={id} name={data.name} />
      </div>
      <NodeToolbar isVisible={!!selected && solo} position={Position.Top} offset={32}>
        <GroupToolbar id={id} color={c} />
      </NodeToolbar>
    </div>
  )
}
export default memo(GroupNode)
