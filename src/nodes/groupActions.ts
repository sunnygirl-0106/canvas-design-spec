/**
 * 打组工具条上的两个批量动作：
 * - 整组执行：组内「有上游 / 还空着」的节点按连线层级依次假生成（上游先出，下游排队）；
 * - 批量下载：组内有素材的图片 / 视频、有内容的文本，逐个触发浏览器下载。
 */
import { groupDepths, upstreamOf, useCanvas, type CNode, type NodeData } from '../store/canvas'
import { useUi } from '../store/ui'
import { videos } from '../data/media'
import { toolByKey } from '../data/tools'
import { toolResult } from '../toolbox/runTool'
import { RESULT_POOL, SAMPLE_TEXT } from '../generator/GeneratorPanel'

/** 组内可执行的节点：不是生成中，且有上游连线或还是空的 */
export function runnableIn(id: string, nodes: CNode[], edges = useCanvas.getState().edges) {
  return nodes.filter((n) => n.parentId === id && n.type !== 'group' && n.data.status !== 'generating'
    && (n.data.status === 'empty' || edges.some((e) => e.target === n.id)))
}

/** 组内能下载的东西 */
export const downloadableIn = (id: string, nodes: CNode[]) =>
  nodes.filter((n) => n.parentId === id && (n.data.src || (n.type === 'text' && n.data.text?.trim())))

function resultFor(n: CNode, up: CNode[], i: number): Partial<NodeData> {
  if (n.type === 'text') return { text: SAMPLE_TEXT }
  if (n.type === 'audio') return { src: undefined, dur: 6.4, label: 'AI生成' }
  if (n.type === 'video') {
    const d = up.find((u) => u.type === 'video' && u.data.src)?.data
    return { ...(d ? { src: d.src, poster: d.poster, dur: d.dur ?? 5, w: d.w, h: d.h } : videos.livingRoom), label: 'AI生成', focus: undefined }
  }
  const tool = n.data.tool ? toolByKey(n.data.tool) : undefined
  const source = up.find((u) => u.type === 'image' && u.data.src)
  if (tool && source) return toolResult(tool, source)
  const p = RESULT_POOL[i % RESULT_POOL.length]
  return { src: p.src, w: p.w, h: p.h, label: 'AI生成' }
}

export function runGroup(id: string) {
  const c = useCanvas.getState()
  const kids = c.nodes.filter((n) => n.parentId === id)
  const todo = runnableIn(id, c.nodes, c.edges)
  const ui = useUi.getState()
  if (!todo.length) { ui.showToast('组内没有需要执行的节点：先连上游或放一个空节点', undefined, 2600); return }
  c.snapshot()
  const depth = groupDepths(kids, c.edges)
  const levels = [...new Set(todo.map((n) => depth.get(n.id)!))].sort((a, b) => a - b)
  todo.forEach((n, i) => {
    // 同层并行，下一层等上一层出完再出
    const step = levels.indexOf(depth.get(n.id)!)
    c.fakeGenerate(n.id, resultFor(n, upstreamOf(n.id, c.nodes, c.edges), i), (n.type === 'text' ? 1800 : 2500) + step * 2200)
  })
  ui.showToast(`整组执行：${todo.length} 个节点${levels.length > 1 ? `按连线分 ${levels.length} 批` : ''}开始生成`, undefined, 2800)
}

const extOf = (n: CNode) => n.data.src?.match(/\.(\w{2,4})(?:[?#]|$)/)?.[1] ?? (n.type === 'video' ? 'mp4' : n.type === 'audio' ? 'mp3' : 'png')

export function downloadGroup(id: string) {
  const { nodes } = useCanvas.getState()
  const g = nodes.find((n) => n.id === id)
  const files = downloadableIn(id, nodes)
  const ui = useUi.getState()
  if (!g || !files.length) { ui.showToast('组内还没有可下载的素材', undefined, 2200); return }
  files.forEach((n, i) => {
    // 连着点太快浏览器会拦，错开一点
    setTimeout(() => {
      const a = document.createElement('a')
      const blob = n.data.src ? undefined : URL.createObjectURL(new Blob([n.data.text!], { type: 'text/plain;charset=utf-8' }))
      a.href = n.data.src ?? blob!
      a.download = `${g.data.name}-${n.data.name}.${n.data.src ? extOf(n) : 'txt'}`
      document.body.appendChild(a)
      a.click()
      a.remove()
      if (blob) setTimeout(() => URL.revokeObjectURL(blob), 1000)
    }, i * 180)
  })
  ui.showToast(`正在下载「${g.data.name}」的 ${files.length} 个文件`, undefined, 2400)
}
