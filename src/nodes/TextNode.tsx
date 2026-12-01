import { memo, useState } from 'react'
import { NodeToolbar, Position, type NodeProps } from '@xyflow/react'
import { Maximize2 } from 'lucide-react'
import { useCanvas, type CNode } from '../store/canvas'
import { useUi } from '../store/ui'
import GeneratorPanel from '../generator/GeneratorPanel'
import NodeShell, { NodeName } from './NodeShell'
import ColorToolbar, { mix, rgba } from './ColorToolbar'

const BASE = '#222226'

/**
 * 文本节点 —— 照 text-node-7a.html（空状态）与 文本节点打组-1b.html（有内容 / 着色 / 选中）：
 * 右下切角 + 折角、外置「● T 名称」标题；双击进编辑，悬停时右上浮出 ⤢ 打开大屏编辑；
 * 选中时右侧竖排着色条，下方是文本生成面板。
 */
function TextNode({ id, data, selected }: NodeProps<CNode>) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const c = data.color
  const generating = data.status === 'generating'
  const solo = useCanvas((s) => s.nodes.filter((n) => n.selected).length === 1)

  const commit = () => {
    setEditing(false)
    if (draft !== (data.text ?? '')) {
      const s = useCanvas.getState()
      s.snapshot()
      s.updateNode(id, { text: draft, status: draft.trim() ? 'ready' : 'empty' })
    }
  }

  const style = {
    background: c ? `linear-gradient(160deg, ${mix(c, BASE, 0.2)} 0%, ${mix(c, BASE, 0.1)} 70%)` : undefined,
    boxShadow: selected ? `inset 0 0 0 1.5px ${c ? rgba(c, 0.5) : 'rgba(255,255,255,.2)'}, inset 0 1px 0 rgba(255,255,255,.06)` : undefined,
    ['--fold-a' as string]: c ? mix(c, BASE, 0.42) : '#3a3a40',
    ['--fold-b' as string]: c ? mix(c, BASE, 0.3) : '#2e2e33',
  }

  return (
    <NodeShell id={id} kind="text" name={data.name} selected={!!selected} bodyClass="tn-card" bodyStyle={style}
      head={
        <div className="nd-head tn-head">
          <span className="nd-label">
            <span className="tn-t">T</span><NodeName id={id} name={data.name} />
          </span>
        </div>
      }
      extras={<>
        <NodeToolbar isVisible={!!selected && solo} position={Position.Right} offset={38} align="start">
          <ColorToolbar id={id} value={c} vertical />
        </NodeToolbar>
        <NodeToolbar isVisible={!!selected && solo && !editing} position={Position.Bottom} offset={28}>
          <GeneratorPanel id={id} kind="text" />
        </NodeToolbar>
      </>}
    >
      <button className="tn-expand nodrag" title="展开大屏编辑" aria-label="展开大屏编辑"
        onClick={(e) => { e.stopPropagation(); useUi.getState().setBigText(id) }}>
        <Maximize2 size={14} />
      </button>
      {editing ? (
        <textarea className="tn-edit nodrag nowheel" autoFocus value={draft} aria-label="文本内容"
          onChange={(e) => setDraft(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') commit() }} />
      ) : (
        <div className={'tn-text nowheel' + (data.text ? '' : ' ph')} onDoubleClick={() => { setDraft(data.text ?? ''); setEditing(true) }}>
          {data.text || '双击文本进入编辑 · 悬停后点右上角 ⤢ 展开大屏编辑'}
        </div>
      )}
      {generating && <div className="nd-busy"><span className="spin" />正在生成文本…</div>}
      <i className="tn-fold" />
    </NodeShell>
  )
}
export default memo(TextNode)
