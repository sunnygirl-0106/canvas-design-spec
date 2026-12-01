import { useRef } from 'react'
import { ChevronRight, ClipboardPaste, Copy, Group, Plus, Redo2, Trash2, Undo2, Ungroup, Upload } from 'lucide-react'
import { useCanvas } from '../store/canvas'
import { useDismiss, useMenuPos } from './hooks'

export interface MenuPos { x: number; y: number; flowX: number; flowY: number }

function Shell({ pos, onClose, children, label }: { pos: MenuPos; onClose: () => void; children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const p = useMenuPos(ref, pos.x, pos.y)
  useDismiss(ref, onClose)
  return <div ref={ref} className="ctx" role="menu" aria-label={label} style={p} onContextMenu={(e) => e.preventDefault()}>{children}</div>
}

const Item = ({ icon, label, k, disabled, onClick }: { icon: React.ReactNode; label: string; k?: React.ReactNode; disabled?: boolean; onClick?: () => void }) => (
  <div className="ctx-i" role="menuitem" aria-disabled={disabled || undefined} onClick={disabled ? undefined : onClick}>
    {icon}{label}{k && <span className="k">{k}</span>}
  </div>
)

/** 空白处右键：上传 / 添加节点 / 撤销重做 / 粘贴 */
export function PaneMenu({ pos, onClose, onAddNode, onUpload }: { pos: MenuPos; onClose: () => void; onAddNode: () => void; onUpload: () => void }) {
  const c = useCanvas()
  return (
    <Shell pos={pos} onClose={onClose} label="画布菜单">
      <Item icon={<Upload size={16} />} label="上传" onClick={() => { onUpload(); onClose() }} />
      <Item icon={<Plus size={16} />} label="添加节点" k={<ChevronRight size={15} />} onClick={onAddNode} />
      <div className="ctx-sep" />
      <Item icon={<Undo2 size={16} />} label="撤销" k="⌘Z" disabled={!c.past.length} onClick={() => { c.undo(); onClose() }} />
      <Item icon={<Redo2 size={16} />} label="重做" k="⇧⌘Z" disabled={!c.future.length} onClick={() => { c.redo(); onClose() }} />
      <Item icon={<ClipboardPaste size={16} />} label="粘贴" k="⌘V" disabled={!c.clipboard} onClick={() => { c.paste({ x: pos.flowX, y: pos.flowY }); onClose() }} />
    </Shell>
  )
}

/** 节点 / 多选右键：复制 / 打组 / 解组 / 删除 */
export function NodeMenu({ pos, onClose }: { pos: MenuPos; onClose: () => void }) {
  const c = useCanvas()
  const sel = c.nodes.filter((n) => n.selected)
  const group = sel.find((n) => n.type === 'group')
  const groupable = sel.filter((n) => n.type !== 'group' && !n.parentId).length >= 1 && !group
  const run = (f: () => void) => () => { f(); onClose() }
  return (
    <Shell pos={pos} onClose={onClose} label="节点菜单">
      <Item icon={<Copy size={16} />} label="复制" k="⌘C" disabled={!sel.some((n) => n.type !== 'group')} onClick={run(c.copySelection)} />
      <Item icon={<ClipboardPaste size={16} />} label="粘贴" k="⌘V" disabled={!c.clipboard} onClick={run(() => c.paste({ x: pos.flowX, y: pos.flowY }))} />
      <div className="ctx-sep" />
      {group
        ? <Item icon={<Ungroup size={16} />} label="解组" k="⇧⌘G" onClick={run(() => c.ungroup(group.id))} />
        : <Item icon={<Group size={16} />} label={sel.length > 1 ? `打组（${sel.length} 个节点）` : '打组'} k="⌘G" disabled={!groupable} onClick={run(() => c.groupSelection())} />}
      <div className="ctx-sep" />
      <Item icon={<Trash2 size={16} />} label="删除" k="⌫" onClick={run(c.deleteSelection)} />
    </Shell>
  )
}
