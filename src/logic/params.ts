/** 工具参数：默认值、改模型后的联动、价格 —— 精简自工具箱 demo 的 logic/params.ts */
import { imageModelById, imageModels, type ImageModel } from '../data/models'
import type { Tool } from '../data/tools'

export interface Dimensions { w: number; h: number }
export interface ToolParams { model: string; ratio: string; size: string; count: number }

export const ratioNumber = (ratio: string) => {
  const [w, h] = ratio.split(':').map(Number)
  return w / h
}

export function nearestRatio(source: Dimensions, model: ImageModel): string {
  const target = source.w / source.h
  return model.ratios.reduce((best, r) =>
    Math.abs(ratioNumber(r) - target) < Math.abs(ratioNumber(best) - target) ? r : best, model.ratios[0] ?? '16:9')
}

export const orientationRatio = (s: Dimensions) => (s.w >= s.h ? '16:9' : '9:16')

const nextSize = (model: ImageModel, prev?: string) =>
  prev && model.sizes.includes(prev) ? prev : model.sizes.includes('2K') ? '2K' : (model.sizes[0] ?? '')
const designSize = (model: ImageModel) => model.sizes.at(-1) ?? ''

export function price(model: ImageModel, size: string, count = 1) {
  return (typeof model.prices === 'number' ? model.prices : (model.prices[size] ?? 0)) * count
}
export const paramsPrice = (p: ToolParams) => price(imageModelById(p.model), p.size, p.count)

/** 参数页初始值：one 类工具与 node 类工具的默认模型、清晰度不同（照 demo 的规则） */
export function toolDefaults(tool: Tool, source: Dimensions): ToolParams {
  if (tool.type === 'one') {
    const portrait = tool.key === 'portrait_texture'
    const model = imageModelById(portrait ? 'gpt-image-2' : 'gemini-3-pro-image-preview')
    return {
      model: model.id,
      ratio: tool.fixedRatio ?? (tool.ratioMode === 'orientation' ? orientationRatio(source) : nearestRatio(source, model)),
      size: nextSize(model, portrait ? '4K' : undefined),
      count: 1,
    }
  }
  const lighting = tool.key === 'cinematic_lighting'
  const model = imageModelById(lighting ? 'gemini-3-pro-image-preview' : 'gpt-image-2')
  return {
    model: model.id,
    ratio: tool.ratioMode === 'follow' ? nearestRatio(source, model) : '16:9',
    size: tool.feature === 'design' ? designSize(model) : nextSize(model, lighting ? '1K' : '4K'),
    count: 1,
  }
}

export function changeModel(p: ToolParams, model: ImageModel, source: Dimensions, tool?: Tool): ToolParams {
  return {
    ...p,
    model: model.id,
    size: tool?.feature === 'design' ? designSize(model) : nextSize(model, p.size),
    ratio: tool?.fixedRatio ?? (tool?.ratioMode === 'follow' || !model.ratios.includes(p.ratio) ? nearestRatio(source, model) : p.ratio),
  }
}

/** node 类工具在提示词面板里点生成前的校验 */
export function validatePrompt(tool: Tool | undefined, prompt: string, hasReference: boolean): string | undefined {
  if (tool?.feature === 'story' && !prompt.trim()) return '请输入提示词'
  if (tool?.feature === 'design' && !prompt.trim() && !hasReference) return '请输入提示词或添加参考图片'
}

export const selectableImageModels = imageModels
