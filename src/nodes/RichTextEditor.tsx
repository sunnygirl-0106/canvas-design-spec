import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { NodeToolbar, Position } from '@xyflow/react'
import { Bold, Check, ChevronDown, Heading1, Heading2, Heading3, Italic, List, ListOrdered, Minus, Strikethrough, TextQuote, Type, Underline } from 'lucide-react'
import { useCanvas, type NodeData } from '../store/canvas'
import { useDismiss } from '../canvas/hooks'
import ColorToolbar from './ColorToolbar'
import { SwatchDot } from './groupIcons'
import { markdownToHtml, tsvToHtml } from './markdown'

const blocks = [
  { tag: 'p', name: '正文', icon: Type }, { tag: 'h1', name: '标题', icon: Heading1 },
  { tag: 'h2', name: '小标题', icon: Heading2 }, { tag: 'h3', name: '副标题', icon: Heading3 },
  { tag: 'ol', name: '有序列表', icon: ListOrdered }, { tag: 'ul', name: '无序列表', icon: List },
]
const marks = [
  { command: 'bold', name: '加粗', icon: Bold }, { command: 'italic', name: '斜体', icon: Italic },
  { command: 'underline', name: '下划线', icon: Underline },
]
// 大屏编辑的平铺工具栏：段落样式、行内格式、插入三组直接点，不走下拉
const bigBlocks = [
  { tag: 'p', name: '正文', icon: Type }, { tag: 'h1', name: '标题', icon: Heading1 },
  { tag: 'h2', name: '小标题', icon: Heading2 }, { tag: 'h3', name: '副标题', icon: Heading3 },
]
const bigMarks = [...marks, { command: 'strikeThrough', name: '删除线', icon: Strikethrough }]
const bigInserts = [
  { tag: 'ul', name: '无序列表', icon: List }, { tag: 'ol', name: '有序列表', icon: ListOrdered },
  { tag: 'blockquote', name: '引用', icon: TextQuote }, { tag: 'hr', name: '分割线', icon: Minus },
]

// Only editor formatting is persisted. Discard attributes and foreign markup.
const tags = new Set(['P', 'DIV', 'BR', 'H1', 'H2', 'H3', 'OL', 'UL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'HR', 'BLOCKQUOTE', 'PRE', 'CODE', 'S', 'DEL', 'STRIKE', 'A'])
function cleanContent(root: ParentNode): DocumentFragment {
  const fragment = document.createDocumentFragment()
  for (const child of root.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) fragment.append(document.createTextNode(child.textContent ?? ''))
    else if (child instanceof HTMLElement) {
      const content = cleanContent(child)
      if (tags.has(child.tagName)) {
        const el = document.createElement(child.tagName.toLowerCase())
        // 链接只留 http(s) 地址，在新标签页打开
        const href = child.getAttribute('href')
        if (el instanceof HTMLAnchorElement && href && /^https?:\/\//.test(href)) {
          el.href = href
          el.target = '_blank'
          el.rel = 'noopener noreferrer'
        }
        el.append(content)
        fragment.append(el)
      } else fragment.append(content)
    }
  }
  return fragment
}

/**
 * 手打的 Markdown：退出编辑时，把连续的纯文字段落（没有任何格式标签）拼回原文再转换一次。
 * 已经用工具条设过格式的段落不动，免得丢掉加粗 / 下划线。
 */
function convertTyped(root: HTMLElement): boolean {
  let run: ChildNode[] = [], lines: string[] = [], cur = '', changed = false
  const flush = () => {
    if (cur) lines.push(cur)
    const html = run.length ? markdownToHtml(lines.join('\n')) : null
    if (html) {
      const template = document.createElement('template')
      template.innerHTML = html
      run[0].before(cleanContent(template.content))
      run.forEach(node => node.remove())
      changed = true
    }
    run = []; lines = []; cur = ''
  }
  const plain = (node: Element) => [...node.childNodes].every(c => c.nodeType === Node.TEXT_NODE || (c as Element).tagName === 'BR')
  for (const child of [...root.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) cur += child.textContent
    else if (child instanceof HTMLBRElement) { lines.push(cur); cur = '' }
    else if (child instanceof HTMLElement && (child.tagName === 'P' || child.tagName === 'DIV') && plain(child)) {
      if (cur) { lines.push(cur); cur = '' }
      lines.push([...child.childNodes].map(c => c.nodeType === Node.TEXT_NODE ? c.textContent : '\n').join(''))
    } else { flush(); continue }
    run.push(child)
  }
  flush()
  return changed
}

const caretInto = (node: Node) => {
  const range = document.createRange()
  range.setStart(node, 0)
  range.collapse(true)
  const sel = window.getSelection()!
  sel.removeAllRanges()
  sel.addRange(range)
}
const emptyBlock = (tag: string) => {
  const el = document.createElement(tag)
  el.append(document.createElement('br'))
  return el
}

/** 光标所在的顶层段落；Chrome 第一行会是裸文字，先包成 <p> */
function caretLine(root: HTMLElement): HTMLElement | null {
  const sel = window.getSelection()
  if (!sel?.isCollapsed || !sel.anchorNode || !root.contains(sel.anchorNode)) return null
  const node = sel.anchorNode
  if (node.nodeType === Node.TEXT_NODE && node.parentNode === root) {
    const offset = sel.anchorOffset
    const p = document.createElement('p')
    ;(node as Text).before(p)
    p.append(node)
    sel.collapse(node, offset)
  }
  const block = (node instanceof Element ? node : node.parentElement)?.closest('p,div')
  return block instanceof HTMLElement && block !== root && root.contains(block) ? block : null
}

/**
 * 边打边变：整行只有 --- / *** / ___ 时立刻变分割线；
 * 行首打 # / ## / ### / - / 1. / > 再加空格，立刻变标题 / 列表 / 引用。
 */
function liveMarkdown(root: HTMLElement): boolean {
  const line = caretLine(root)
  if (!line || line.parentElement !== root && line.parentElement?.tagName !== 'BLOCKQUOTE') return false
  const text = (line.textContent ?? '').replace(/\u00a0/g, ' ')
  if (/^(---|\*\*\*|___)$/.test(text)) {
    const next = emptyBlock('p')
    line.replaceWith(document.createElement('hr'), next)
    caretInto(next)
    return true
  }
  const m = /^(#{1,3}|[-*+]|\d+[.)]|>) $/.exec(text)
  if (!m) return false
  let block: HTMLElement, caret: HTMLElement
  if (m[1].startsWith('#')) block = caret = emptyBlock('h' + m[1].length)
  else if (m[1] === '>') {
    if (line.parentElement !== root) return false
    block = document.createElement('blockquote')
    block.append(caret = emptyBlock('p'))
  } else {
    block = document.createElement(/\d/.test(m[1]) ? 'ol' : 'ul')
    block.append(caret = emptyBlock('li'))
  }
  line.replaceWith(block)
  caretInto(caret)
  return true
}

interface Props {
  id: string
  data: NodeData
  toolbar: boolean
  expanded?: boolean
  onEditing?: (value: boolean) => void
  onDone?: () => void
  /** 内容的自然高度（不受容器高度限制），文本节点据此切换长短两档 */
  onMeasure?: (height: number) => void
}
export default function RichTextEditor({ id, data, toolbar, expanded, onEditing, onDone, onMeasure }: Props) {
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
    // 只有纯文本（AI 生成、旧数据）时，里面的 Markdown 也按格式显示
    const html = data.richHtml || markdownToHtml(data.text ?? '')
    if (html) {
      const template = document.createElement('template')
      template.innerHTML = html
      el.replaceChildren(cleanContent(template.content))
    } else el.textContent = data.text ?? ''
    ownHtml.current = data.richHtml
    range.current = null
    measure()
  }, [data.text, data.richHtml])
  useEffect(() => { if (expanded) editor.current?.focus() }, [expanded])
  function measure() {
    const el = editor.current
    if (!el || !onMeasure) return
    el.style.height = 'auto'
    const height = el.offsetHeight
    el.style.height = ''
    onMeasure(height)
  }
  const syncSelection = () => {
    const sel = window.getSelection()
    if (!sel?.rangeCount || !editor.current?.contains(sel.anchorNode) || !editor.current.contains(sel.focusNode)) return
    range.current = sel.getRangeAt(0).cloneRange()
    const element = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement
    const tag = element?.closest('ol,ul') ?? element?.closest('h1,h2,h3,blockquote')
    setBlock(tag && editor.current.contains(tag) ? tag.tagName.toLowerCase() : 'p')
    // 标题本身就是粗体，别把「加粗」也点亮
    const heading = !!element?.closest('h1,h2,h3')
    setActive(bigMarks.filter(m => !(heading && m.command === 'bold') && document.queryCommandState(m.command)).map(m => m.command))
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
    else if (choice === 'hr') document.execCommand('insertHorizontalRule')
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
      // 引用再点一次取消
      document.execCommand('formatBlock', false, choice === 'blockquote' && block === 'blockquote' ? 'p' : choice)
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

  const button = (key: string, name: string, Icon: typeof Bold, on: boolean, onClick: () => void) =>
    <button key={key} type="button" className={on ? 'on' : undefined} aria-label={name} title={name} aria-pressed={on} onClick={onClick}>
      <Icon size={16} strokeWidth={1.8} />
    </button>
  const bigBar = <div className="rt-bar" ref={menu} role="toolbar" aria-label="文本格式"
    onMouseDown={e => e.preventDefault()} onClick={e => e.stopPropagation()}>
    <div className="rt-bar-group">
      {bigBlocks.map(b => button(b.tag, b.name, b.icon, block === b.tag, () => apply(b.tag, true)))}
    </div>
    <i className="rt-bar-sep" />
    <div className="rt-bar-group">
      {bigMarks.map(m => button(m.command, m.name, m.icon, active.includes(m.command), () => apply(m.command, false)))}
    </div>
    <i className="rt-bar-sep" />
    <div className="rt-bar-group">
      {bigInserts.map(b => button(b.tag, b.name, b.icon, block === b.tag, () => apply(b.tag, true)))}
    </div>
    <button type="button" className="rt-bar-color" aria-label="颜色" title="卡片颜色" aria-expanded={open === 'color'} aria-haspopup="dialog"
      onClick={event => toggle('color', event)}>
      <SwatchDot color={data.color} />颜色<ChevronDown size={12} />
    </button>
    {open === 'color' && <div className="overlay grp-pop grp-pop-color" style={{ left: at }} role="dialog" aria-label="颜色">
      <ColorToolbar id={id} value={data.color} />
    </div>}
  </div>

  return <>
    {expanded ? bigBar : <NodeToolbar position={Position.Top} offset={34} isVisible={toolbar}>{bar}</NodeToolbar>}
    <div ref={editor} className={'rt-content nowheel ' + (expanded ? 'rt-expanded' : 'tn-text') + (editing ? ' nodrag nopan' : '')}
      contentEditable={editing} suppressContentEditableWarning role="textbox" aria-label="文本内容" aria-multiline="true"
      data-placeholder={expanded ? '在这里写剧本、旁白、分镜描述…' : '双击文本进入编辑 · 悬停后点右上角 ⤢ 展开大屏编辑'}
      onDoubleClick={start} onInput={() => { liveMarkdown(editor.current!); save(); measure() }} onBlur={() => {
        if (convertTyped(editor.current!)) { save(); measure() }
        savedUndo.current = false
        if (!expanded) { setEditing(false); onEditing?.(false) }
      }}
      onKeyDown={e => {
        if (!editing) return
        e.stopPropagation()
        if (e.key === 'Escape') { e.currentTarget.blur(); onDone?.() }
        // 引用里在空行回车：跳出引用
        if (e.key === 'Enter' && !e.shiftKey) {
          const line = caretLine(e.currentTarget)
          const quote = line?.parentElement
          if (line && quote?.tagName === 'BLOCKQUOTE' && !line.textContent) {
            e.preventDefault()
            const next = emptyBlock('p')
            quote.after(next)
            line.remove()
            if (!quote.childElementCount) quote.remove()
            caretInto(next)
            save(); measure()
          }
        }
      }}
      onPaste={e => {
        e.preventDefault()
        const text = e.clipboardData.getData('text/plain')
        const html = tsvToHtml(text) ?? markdownToHtml(text)
        if (!html) { document.execCommand('insertText', false, text); return }
        const template = document.createElement('template')
        template.innerHTML = html
        const clean = document.createElement('div')
        clean.append(cleanContent(template.content))
        document.execCommand('insertHTML', false, clean.innerHTML)
        editor.current!.querySelectorAll('[style]').forEach(child => child.removeAttribute('style'))
      }}
      onDrop={e => e.preventDefault()} />
  </>
}
