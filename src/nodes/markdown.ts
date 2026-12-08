/**
 * 粘贴 / AI 生成的纯文本 → 文本节点富文本。只认编辑器能保存的格式：
 * 标题（# ~ ###，更深的按 ### 算）、分割线、引用、代码块、有序 / 无序 / 任务列表（可嵌套）、表格，
 * 行内的 **加粗**、*斜体*、~~删除线~~、`代码`、[链接](https://…)。
 * 文本里没有这些标记时返回 null，调用方照纯文本处理。
 */
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inline(s: string) {
  // 行内代码先抽出来，里面的 * _ ~ 不再当格式
  const codes: string[] = []
  let html = escape(s.trim()).replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(`<code>${c}</code>`) - 1}\u0000`)
  html = html
    .replace(/!\[([^\]]*)\]\([^)\s]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => /^https?:\/\//.test(url) ? `<a href="${url}">${text}</a>` : text)
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a, b) => `<strong>${a ?? b}</strong>`)
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)|(^|[^_\w])_(?!\s)(.+?)_(?!\w)/g,
      (_, p1, a, p2, b) => `${p1 ?? p2}<em>${a ?? b}</em>`)
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[+i])
}

const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/
const FENCE = /^\s{0,3}(```|~~~)/
const QUOTE = /^\s{0,3}>\s?(.*)$/
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const ROW = /^\s*\|.*\|\s*$/
const DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|')

function table(rows: string[][]) {
  const [head, ...body] = rows
  const tr = (row: string[], tag: string) => `<tr>${row.map(c => `<${tag}>${inline(c)}</${tag}>`).join('')}</tr>`
  return `<table><thead>${tr(head, 'th')}</thead><tbody>${body.map(r => tr(r, 'td')).join('')}</tbody></table>`
}

interface Item { indent: number; ordered: boolean; text: string }
/** 连续的列表行按缩进嵌套：比上一项缩进更深的挂到上一项里面 */
function list(items: Item[], from: number): [string, number] {
  const { indent, ordered } = items[from]
  const tag = ordered ? 'ol' : 'ul'
  let html = '', i = from
  while (i < items.length && items[i].indent >= indent) {
    if (items[i].indent > indent) {
      const [nested, next] = list(items, i)
      html = html.replace(/<\/li>$/, nested + '</li>')
      i = next
      continue
    }
    if (items[i].ordered !== ordered) break
    const task = /^\[([ xX])\]\s+(.*)$/.exec(items[i].text)
    const text = task ? `${task[1] === ' ' ? '☐' : '☑'} ${inline(task[2])}` : inline(items[i].text)
    html += `<li>${text}</li>`
    i++
  }
  return [`<${tag}>${html}</${tag}>`, i]
}

/** 从 Excel / 表格软件复制出来的制表符分隔文本：至少两行、每行列数相同 */
export function tsvToHtml(text: string): string | null {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n')
  if (lines.length < 2) return null
  const rows = lines.map(l => l.split('\t'))
  if (rows[0].length < 2 || rows.some(r => r.length !== rows[0].length)) return null
  return table(rows)
}

export function markdownToHtml(text: string): string | null {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let marked = false
  for (let i = 0; i < lines.length;) {
    const line = lines[i]
    const h = HEADING.exec(line)
    const fence = FENCE.exec(line)
    if (h) {
      const level = Math.min(h[1].length, 3)
      out.push(`<h${level}>${inline(h[2])}</h${level}>`)
      i++
    } else if (RULE.test(line)) {
      out.push('<hr>')
      i++
    } else if (fence) {
      const code: string[] = []
      for (i++; i < lines.length && !lines[i].trimStart().startsWith(fence[1]); i++) code.push(lines[i])
      out.push(`<pre><code>${escape(code.join('\n'))}</code></pre>`)
      i++
    } else if (QUOTE.test(line)) {
      const quoted: string[] = []
      for (; i < lines.length && QUOTE.test(lines[i]); i++) quoted.push(QUOTE.exec(lines[i])![1])
      const inner = markdownToHtml(quoted.join('\n')) ?? quoted.filter(q => q.trim()).map(q => `<p>${inline(q)}</p>`).join('')
      out.push(`<blockquote>${inner}</blockquote>`)
    } else if (ROW.test(line) && DIVIDER.test(lines[i + 1] ?? '')) {
      const rows = [cells(line)]
      for (i += 2; i < lines.length && ROW.test(lines[i]); i++) rows.push(cells(lines[i]))
      out.push(table(rows))
    } else if (ITEM.test(line)) {
      const items: Item[] = []
      for (; i < lines.length && ITEM.test(lines[i]); i++) {
        const [, space, marker, body] = ITEM.exec(lines[i])!
        items.push({ indent: space.replace(/\t/g, '    ').length, ordered: /\d/.test(marker), text: body })
      }
      // 第一项缩进最浅，否则嵌套无从挂起
      const base = Math.min(...items.map(it => it.indent))
      for (let at = 0; at < items.length;) {
        if (items[at].indent > base) items[at].indent = base
        const [html, next] = list(items, at)
        out.push(html)
        at = next
      }
    } else {
      if (line.trim()) {
        const html = inline(line)
        if (html !== escape(line.trim())) marked = true
        out.push(`<p>${html}</p>`)
      }
      i++
      continue
    }
    marked = true
  }
  return marked ? out.join('') : null
}
