/**
 * 工具箱「生成」之后发生的事（照工具箱 demo 的两种流程）：
 * - one：右侧建结果节点并连线 → 生成中 → 源图对得上出真实结果，否则出「示意」；底部给一条可撤销的提示。
 * - node：右侧建一个带工具标记的空节点并选中，生成面板接管（补充提示词后再生成）。
 */
import { useCanvas, type CNode } from '../store/canvas'
import { useGenerator } from '../store/generator'
import { useUi } from '../store/ui'
import { matchingResult } from '../data/demoAssets'
import type { Tool } from '../data/tools'
import { paramsPrice, type ToolParams } from '../logic/params'

const HINT_FILTER: Record<string, string> = {
  portrait_texture: 'contrast(1.06) saturate(1.12) brightness(1.04)',
  cinematic_lighting: 'contrast(1.18) saturate(.86) sepia(.18) brightness(.92)',
  evolve_backward_10: 'brightness(.9) hue-rotate(-8deg)',
  evolve_backward: 'brightness(.95) hue-rotate(-4deg)',
  evolve_forward: 'brightness(1.05) hue-rotate(4deg)',
  evolve_forward_15: 'brightness(1.1) hue-rotate(10deg) saturate(1.1)',
}

export function numberedName(prefix: string, nodes: CNode[]) {
  const nums = nodes.map((n) => n.data.name).filter((n) => n.startsWith(prefix))
    .map((n) => n.slice(prefix.length)).filter((s) => /^\d+$/.test(s)).map(Number)
  return `${prefix}${Math.max(0, ...nums) + 1}`
}

/** 结果出图：对得上 → 真实结果；对不上 → 源图 + 滤镜 + 「示意」 */
export function toolResult(tool: Tool, source: CNode) {
  const real = matchingResult(tool.key, source.data.src)
  if (real) return { src: real.src, w: real.w, h: real.h, label: 'AI生成', grid: tool.layout }
  return { src: source.data.src, w: source.data.w, h: source.data.h, label: '示意', filter: HINT_FILTER[tool.key] ?? 'saturate(1.2) contrast(1.05)' }
}

export function runTool(tool: Tool, sourceId: string, params: ToolParams) {
  const c = useCanvas.getState()
  const source = c.nodes.find((n) => n.id === sourceId)
  if (!source) return
  const ui = useUi.getState()
  ui.closeToolbox()

  if (tool.type === 'one') {
    const name = tool.key === 'portrait_texture' ? numberedName(tool.title, c.nodes) : `${source.data.name} - ${tool.title}`
    const id = c.spawnRight(sourceId, 'image', { name, w: source.data.w, h: source.data.h })
    c.select([sourceId])
    c.fakeGenerate(id, toolResult(tool, source))
    const cost = paramsPrice(params)
    ui.showToast(`已开始「${tool.title}」✦${cost}`, {
      label: '撤销',
      run: () => {
        const s = useCanvas.getState()
        s.snapshot()
        s.onNodesChange([{ type: 'remove', id }])
        useUi.getState().showToast('已撤销，未扣星钻', undefined, 2400)
      },
    })
    return
  }

  const id = c.spawnRight(sourceId, 'image', { name: numberedName(tool.title, c.nodes), tool: tool.key, w: 16, h: 9 })
  useGenerator.getState().patch(id, { imageModel: params.model, imgRatio: params.ratio, imgSize: params.size, imgCount: params.count, prompt: '' })
  c.select([id])
}
