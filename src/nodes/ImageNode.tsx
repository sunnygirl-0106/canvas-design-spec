import { memo } from 'react'
import { NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { Globe, Image as ImageIcon } from 'lucide-react'
import { useCanvas, type CNode } from '../store/canvas'
import { demoAssets } from '../data/demoAssets'
import { toolByKey } from '../data/tools'
import GeneratorPanel from '../generator/GeneratorPanel'
import NodeShell from './NodeShell'
import ImageToolbar from './ImageToolbar'

/**
 * 图片节点：有图 → 画面 + 角标；空 → 居中占位图标；
 * 由工具箱 node 类工具建出来的空节点 → 虚线框 + 循环示例视频 +「示例」角标（照工具箱 demo）。
 * 选中就出下方图片生成面板；有图时上方再加一条工具栏（含工具箱）。
 */
function ImageNode({ id, data, selected }: NodeProps<CNode>) {
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)
  const ready = data.status === 'ready' && !!data.src
  const tool = data.tool ? toolByKey(data.tool) : undefined
  const example = data.tool ? demoAssets[data.tool] : undefined
  const ratio = data.w && data.h ? data.w / data.h : 16 / 10

  return (
    <NodeShell id={id} kind="image" name={data.name} selected={!!selected} ratio={ratio}
      bodyClass={(tool && !ready ? 'tool-pending' : '') + (data.panorama ? ' pano' : '') + (data.alpha && ready ? ' alpha' : '')}
      extras={<>
        <NodeToolbar isVisible={!!selected && solo && ready} position={Position.Top} offset={34}>
          <ImageToolbar id={id} />
        </NodeToolbar>
        {/* 和 demo-canvas 一样：选中就出提示词框 —— 有图时上面是工具栏、下面是面板，可以接着改图或重新生成 */}
        <NodeToolbar isVisible={!!selected && solo} position={Position.Bottom} offset={28}>
          <GeneratorPanel id={id} kind="image" />
        </NodeToolbar>
      </>}
    >
      {data.src ? (
        <img className="nd-img" src={data.src} alt={data.name} draggable={false} style={data.filter ? { filter: data.filter } : undefined} />
      ) : example ? (
        <video className="nd-img" src={example.video} poster={example.poster} autoPlay muted loop playsInline />
      ) : (
        <span className="nd-ph"><ImageIcon size={20} /></span>
      )}
      {example && !data.src && <span className="nd-badge">示例</span>}
      {data.label && ready && <span className={'nd-wm' + (data.label === '示意' ? ' hint' : '')}>{data.label}</span>}
      {data.panorama && ready && <span className="nd-pano"><Globe size={12} />720° 全景</span>}
      {data.grid && ready && <i className="nd-grid" style={{ ['--n' as string]: data.grid }} />}
      {data.status === 'generating' && <div className="nd-busy"><span className="spin" />生成中…</div>}
    </NodeShell>
  )
}
export default memo(ImageNode)
