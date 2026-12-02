import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { NodeToolbar, Position } from '@xyflow/react'
import { Bold, Check, ChevronDown, Heading1, Heading2, Heading3, Italic, List, ListOrdered, Type, Underline } from 'lucide-react'
import { useCanvas, type NodeData } from '../store/canvas'
import { useDismiss } from '../canvas/hooks'
import ColorToolbar from './ColorToolbar'
import { SwatchDot } from './groupIcons'

const blocks = [
  { tag: 'p', name: '正文', icon: Type }, { tag: 'h1', name: '标题', icon: Heading1 },
  { tag: 'h2', name: '小标题', icon: Heading2 }, { tag: 'h3', name: '副标题', icon: Heading3 },
  { tag: 'ol', name: '有序列表', icon: ListOrdered }, { tag: 'ul', name: '无序列表', icon: List },
]
const marks = [
  { command: 'bold', name: '加粗', icon: Bold }, { command: 'italic', name: '斜体', icon: Italic },
  { command: 'underline', name: '下划线', icon: Underline },
]

// Only editor formatting is persisted. Discard attributes and foreign markup.
const tags = new Set(['P', 'DIV', 'BR', 'H1', 'H2', 'H3', 'OL', 'UL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U'])
function cleanContent(root: ParentNode): DocumentFragment {
  const fragment = document.createDocumentFragment()
  for (const child of root.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) fragment.append(document.createTextNode(child.textContent ?? ''))
    else if (child instanceof HTMLElement) {
      const content = cleanContent(child)
      if (tags.has(child.tagName)) {
        const el = document.createElement(child.tagName.toLowerCase())
        el.append(content)
        fragment.append(el)
      } else fragment.append(content)
    }
  }
  return fragment
}

interface Props {
  id: string
  data: NodeData
  toolbar: boolean
  expanded?: boolean
  onEditing?: (value: boolean) => void
  onDone?: () => void
}
export default function RichTextEditor({ id, data, toolbar, expanded, onEditing, onDone }: Props) {
  const editor = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const range = useRef<Range | null>(null)
  const ownHtml = useRef<string>()
  const savedUndo = useRef(false)
  const [editing, setEditing] = useState(!!expanded)
  const [open, setOpen] = useState<'color' | 'style'>()
  const [at, setAt] = useState(0)
  const [block, setBlock] = useState('p')
  const [active, setActive] = useState<string[]>([])
  const current = blocks.find(b => b.tag === block) ?? blocks[0]
  useDismiss(menu, () => setOpen(undefined), !!open)
  const toggle = (choice: 'color' | 'style', event: MouseEvent<HTMLButtonElement>) => {
    setAt(event.currentTarget.getBoundingClientRect().left - menu.current!.getBoundingClientRect().left)
    setOpen(open === choice ? undefined : choice)
  }

  useLayoutEffect(() => {
    const el = editor.current!
    if (data.richHtml !== undefined && data.richHtml === ownHtml.current) return
    if (data.richHtml) {
      const template = document.createElement('template')
      template.innerHTML = data.richHtml
      el.replaceChildren(cleanContent(template.content))
    } else el.textContent = data.text ?? ''
    ownHtml.current = data.richHtml
    range.current = null
  }, [data.text, data.richHtml])
  useEffect(() => { if (expanded) editor.current?.focus() }, [expanded])
  const syncSelection = () => {
    const sel = window.getSelection()
    if (!sel?.rangeCount || !editor.current?.contains(sel.anchorNode) || !editor.current.contains(sel.focusNode)) return
    range.current = sel.getRangeAt(0).cloneRange()
    const element = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement
    const tag = element?.closest('ol,ul') ?? element?.closest('h1,h2,h3')
    setBlock(tag && editor.current.contains(tag) ? tag.tagName.toLowerCase() : 'p')
    setActive(marks.filter(m => document.queryCommandState(m.command)).map(m => m.command))
  }
  useEffect(() => {
    if (!toolbar) return
    document.addEventListener('selectionchange', syncSelection)
    return () => document.removeEventListener('selectionchange', syncSelection)
  }, [toolbar])

  const save = () => {
    const el = editor.current!
    const clean = document.createElement('div')
    clean.append(cleanContent(el))
    const richHtml = clean.innerHTML
    if (richHtml === ownHtml.current) return
    const s = useCanvas.getState()
    if (!savedUndo.current) { s.snapshot(); savedUndo.current = true }
    const text = el.innerText
    ownHtml.current = richHtml
    s.updateNode(id, { text, richHtml, status: text.trim() ? 'ready' : 'empty' })
  }
  const start = () => {
    const el = editor.current!
    el.contentEditable = 'true'
    setEditing(true)
    onEditing?.(true)
    el.focus()
  }
  const apply = (choice: string, paragraph: boolean) => {
    const el = editor.current!
    const previous = range.current?.cloneRange()
    start()
    const sel = window.getSelection()!
    const target = previous && el.contains(previous.commonAncestorContainer) ? previous : document.createRange()
    if (target !== previous) target.selectNodeContents(el)
    sel.removeAllRanges()
    sel.addRange(target)
    document.execCommand('styleWithCSS', false, 'false')
    if (!paragraph) document.execCommand(choice)
    else if (choice === 'ol' || choice === 'ul') {
      const list = choice === 'ol' ? 'insertOrderedList' : 'insertUnorderedList'
      if (!document.queryCommandState('insertOrderedList') && !document.queryCommandState('insertUnorderedList')) {
        document.execCommand('formatBlock', false, 'p')
      }
      if (!document.queryCommandState(list)) document.execCommand(list)
    } else {
      for (const list of ['insertOrderedList', 'insertUnorderedList']) {
        if (document.queryCommandState(list)) document.execCommand(list)
      }
      document.execCommand('formatBlock', false, choice)
    }
    // Browsers sometimes copy the previous heading's font size onto child spans.
    el.querySelectorAll('[style]').forEach(child => child.removeAttribute('style'))
    save()
    syncSelection()
    setOpen(undefined)
  }
  const bar = <div className="itb-anchor rt-anchor nodrag nopan nowheel" ref={menu}
    onMouseDown={e => e.preventDefault()} onClick={e => e.stopPropagation()}>
    <div className="vtool-ring">
      <div className="vtool" role="toolbar" aria-label="文本格式">
        <button type="button" aria-label="颜色" aria-expanded={open === 'color'} aria-haspopup="dialog" onClick={event => toggle('color', event)}>
          <SwatchDot color={data.color} />颜色<i className="itool-caret"><ChevronDown size={11} /></i>
        </button>
        <button type="button" aria-label="段落样式" aria-expanded={open === 'style'} aria-haspopup="menu" onClick={event => toggle('style', event)}>
          <current.icon size={15} />{current.name}<i className="itool-caret"><ChevronDown size={11} /></i>
        </button>
        <i className="itool-sep" />
        {marks.map(mark => <button key={mark.command} type="button" className={'ic' + (active.includes(mark.command) ? ' on' : '')}
          aria-label={mark.name} title={mark.name} aria-pressed={active.includes(mark.command)}
          onClick={() => apply(mark.command, false)}><mark.icon size={15} /></button>)}
      </div>
    </div>
    {open === 'color' && <div className="overlay grp-pop grp-pop-color" style={{ left: at }} role="dialog" aria-label="颜色">
      <ColorToolbar id={id} value={data.color} />
    </div>}
    {open === 'style' && <div className="overlay grp-pop rt-menu" style={{ left: at }} role="menu" aria-label="段落样式">
      {blocks.map(item => <button key={item.tag} type="button" role="menuitemradio" aria-checked={current.tag === item.tag} onClick={() => apply(item.tag, true)}>
        <item.icon size={15} />{item.name}{current.tag === item.tag && <Check size={14} />}
      </button>)}
    </div>}
  </div>

  return <>
    {expanded ? bar : <NodeToolbar position={Position.Top} offset={34} isVisible={toolbar}>{bar}</NodeToolbar>}
    <div ref={editor} className={'rt-content nowheel ' + (expanded ? 'rt-expanded' : 'tn-text') + (editing ? ' nodrag nopan' : '')}
      contentEditable={editing} suppressContentEditableWarning role="textbox" aria-label="文本内容" aria-multiline="true"
      data-placeholder={expanded ? '在这里写剧本、旁白、分镜描述…' : '双击文本进入编辑 · 悬停后点右上角 ⤢ 展开大屏编辑'}
      onDoubleClick={start} onInput={save} onBlur={() => {
        savedUndo.current = false
        if (!expanded) { setEditing(false); onEditing?.(false) }
      }}
      onKeyDown={e => {
        if (!editing) return
        e.stopPropagation()
        if (e.key === 'Escape') { e.currentTarget.blur(); onDone?.() }
      }}
      onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }}
      onDrop={e => e.preventDefault()} />
  </>
}
