import { memo, useState } from 'react'
import { NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { Maximize2 } from 'lucide-react'
import { useCanvas, type CNode } from '../store/canvas'
import { useUi } from '../store/ui'
import RichTextEditor from './RichTextEditor'
import GeneratorPanel from '../generator/GeneratorPanel'
import NodeShell, { NodeName } from './NodeShell'
import { mix, rgba } from './ColorToolbar'

const BASE = '#222226'
/** 短卡 300 高，减去上下内边距后能放下的内容高度；超过就换 480 高的长卡 */
const SHORT_FIT = 300 - 24 - 20

/**
 * 文本节点 —— 照 text-node-7a.html（空状态）与 文本节点打组-1b.html（有内容 / 着色 / 选中）：
 * 右下切角 + 折角、外置「● T 名称」标题；双击进编辑，悬停时右上浮出 ⤢ 打开大屏编辑；
 * 选中时上方显示颜色和文本格式工具条，下方是文本生成面板。
 */
function TextNode({ id, data, selected }: NodeProps<CNode>) {
  const [editing, setEditing] = useState(false)
  const [tall, setTall] = useState(false)
  const c = data.color
  const generating = data.status === 'generating'
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)

  const style = {
    background: c ? `linear-gradient(160deg, ${mix(c, BASE, 0.2)} 0%, ${mix(c, BASE, 0.1)} 70%)` : undefined,
    boxShadow: selected ? `inset 0 0 0 1.5px ${c ? rgba(c, 0.5) : 'rgba(255,255,255,.2)'}, inset 0 1px 0 rgba(255,255,255,.06)` : undefined,
    ['--fold-a' as string]: c ? mix(c, BASE, 0.42) : '#3a3a40',
    ['--fold-b' as string]: c ? mix(c, BASE, 0.3) : '#2e2e33',
  }

  return (
    <NodeShell id={id} kind="text" name={data.name} selected={!!selected} bodyClass={'tn-card' + (tall ? ' tall' : '')} bodyStyle={style}
      head={
        <div className="nd-head tn-head">
          <span className="nd-label">
            <span className="tn-t">T</span><NodeName id={id} name={data.name} />
          </span>
        </div>
      }
      extras={<>
        <NodeToolbar isVisible={!!selected && solo && !editing} position={Position.Bottom} offset={28}>
          <GeneratorPanel id={id} kind="text" />
        </NodeToolbar>
      </>}
    >
      <button className="tn-expand nodrag" title="展开大屏编辑" aria-label="展开大屏编辑"
        onClick={(e) => { e.stopPropagation(); useUi.getState().setBigText(id) }}>
        <Maximize2 size={14} />
      </button>
      <RichTextEditor id={id} data={data} toolbar={!!selected && solo} onEditing={setEditing}
        onMeasure={(height) => setTall(height > SHORT_FIT)} />
      {generating && <div className="nd-busy"><span className="spin" />正在生成文本…</div>}
      <i className="tn-fold" />
    </NodeShell>
  )
}
export default memo(TextNode)
