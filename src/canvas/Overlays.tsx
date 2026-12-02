import { useRef } from 'react'
import { Minimize2, X } from 'lucide-react'
import { useUi } from '../store/ui'
import { useCanvas } from '../store/canvas'
import RichTextEditor from '../nodes/RichTextEditor'
import { useDismiss } from './hooks'

/** 底部居中的提示条（可带一个动作，比如「撤销」） */
export function ToastBar() {
  const toast = useUi((s) => s.toast)
  const hide = useUi((s) => s.hideToast)
  if (!toast) return null
  return (
    <div className="toast" role="status" key={toast.id}>
      <span>{toast.text}</span>
      {toast.action && <button onClick={() => { toast.action!.run(); hide() }}>{toast.action.label}</button>}
    </div>
  )
}

const KEYS: [string, string][] = [
  ['⌘ Z / ⇧⌘ Z', '撤销 / 重做'],
  ['⌘ C / ⌘ V', '复制 / 粘贴节点'],
  ['⌘ G / ⇧⌘ G', '打组 / 解组'],
  ['⌫', '删除选中'],
  ['Shift + 点击', '多选'],
  ['V / H', '框选 / 抓手'],
  ['双指滚动', '平移画布'],
  ['双指捏合 / ⌘ 滚轮', '缩放'],
  ['双击文本', '编辑文本节点'],
  ['双击节点名', '重命名'],
  ['Esc', '取消选中 / 关闭浮层'],
  ['?', '打开快捷键面板'],
]

export function Shortcuts() {
  const open = useUi((s) => s.shortcuts)
  const set = useUi((s) => s.setShortcuts)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => set(false), open)
  if (!open) return null
  return (
    <div className="overlay shortcuts" ref={ref} role="dialog" aria-label="快捷键">
      <header><b>快捷键</b><button aria-label="关闭" onClick={() => set(false)}><X size={15} /></button></header>
      <dl>{KEYS.map(([k, v]) => <div key={k}><dt>{v}</dt><dd>{k}</dd></div>)}</dl>
    </div>
  )
}

/** 文本节点「⤢」展开的大屏编辑 */
export function BigTextEditor() {
  const id = useUi((s) => s.bigText)
  const close = useUi((s) => s.setBigText)
  const node = useCanvas((s) => s.nodes.find((n) => n.id === id))
  if (!id || !node) return null
  const done = () => close(null)
  return (
    <div className="big-text-mask" onMouseDown={(e) => { if (e.target === e.currentTarget) done() }}>
      <div className="big-text" role="dialog" aria-label="大屏编辑">
        <header><b>T {node.data.name}</b><button aria-label="收起" onClick={done}><Minimize2 size={15} /></button></header>
        <RichTextEditor key={id} id={id} data={node.data} toolbar expanded onDone={done} />
        <footer><span>{node.data.text?.length ?? 0} 字</span><button onClick={done}>完成</button></footer>
      </div>
    </div>
  )
}
