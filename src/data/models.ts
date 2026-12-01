/** 三类节点各自的模型清单。视频模型照 Figma「07 模型选择浮层」，图片模型沿用工具箱 demo。 */

export interface ImageModel {
  id: string
  name: string
  ratios: string[]
  sizes: string[]
  prices: number | Record<string, number>
  recommended?: boolean
}

export const imageModels: ImageModel[] = [
  { id: 'gemini-3-pro-image-preview', name: 'Phan nano Image 3 Pro', recommended: true,
    ratios: ['16:9', '9:16', '1:1', '4:3', '21:9'], sizes: ['1K', '2K', '4K'], prices: { '1K': 94, '2K': 94, '4K': 168 } },
  { id: 'gpt-image-2', name: 'Phan image2',
    ratios: ['1:1', '16:9', '9:16', '4:3', '3:4', '3:2', '2:3', '21:9'], sizes: ['1K', '2K', '4K'], prices: { '1K': 55, '2K': 97, '4K': 218 } },
  { id: 'doubao-seedream-5.0-lite', name: 'Doubao-seedream-5.0-lite',
    ratios: ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9'], sizes: ['2K', '3K'], prices: 46 },
  { id: 'doubao-seedream-4.5', name: 'Doubao-seedream-4.5',
    ratios: ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9'], sizes: ['2K', '3K', '4K'], prices: 53 },
  { id: 'doubao-seedream-4.0', name: 'Seedream 4.0',
    ratios: ['1:1', '4:3', '3:4', '16:9', '9:16', '3:2', '2:3', '21:9'], sizes: ['2K', '3K', '4K'], prices: 42 },
]
export const imageModelById = (id: string) => imageModels.find((m) => m.id === id) ?? imageModels[0]

export interface VideoModel {
  id: string
  name: string
  /** 推荐项下面那行参数说明 */
  spec?: string
  recommended?: boolean
  /** 置灰：当前模式不可用 */
  disabled?: boolean
  price: number
}

export const videoModels: VideoModel[] = [
  { id: 'seedance-2.5', name: 'Seedance 2.5', recommended: true, spec: '4–30s · 480p/720p/1080p · 最多 10 段视频', price: 188 },
  { id: 'seedance-2.0', name: 'Seedance 2.0', price: 160 },
  { id: 'sd-2.0-1080p', name: 'SD 2.0 1080p', price: 240 },
  { id: 'sd-2.0-4k', name: 'SD 2.0 4K', price: 420 },
  { id: 'seedance-2.0-fast', name: 'Seedance 2.0 Fast', price: 96 },
  { id: 'seedance-2.0-mini', name: 'Seedance 2.0 Mini', price: 60 },
  { id: 'seedance-1.5', name: 'Seedance 1.5', disabled: true, price: 80 },
  { id: 'kling-o1', name: '可灵 O1', disabled: true, price: 200 },
  { id: 'wan-2.2', name: 'Wan 2.2', disabled: true, price: 90 },
  { id: 'wan-2.2-t2v', name: 'Wan 2.2 文生视频', disabled: true, price: 90 },
  { id: 'wan-2.2-i2v', name: 'Wan 2.2 图生视频', disabled: true, price: 90 },
]
export const videoModelById = (id: string) => videoModels.find((m) => m.id === id) ?? videoModels[0]

export interface TextModel { id: string; name: string; price: number; recommended?: boolean }
export const textModels: TextModel[] = [
  { id: 'gemini-3.1-pro', name: 'Phan Gemini 3.1 Pro', price: 50, recommended: true },
  { id: 'gemini-3.1-flash', name: 'Phan Gemini 3.1 Flash', price: 12 },
  { id: 'deepseek-v4', name: 'DeepSeek V4', price: 20 },
]
export const textModelById = (id: string) => textModels.find((m) => m.id === id) ?? textModels[0]

/** 账户余额（演示用常量） */
export const BALANCE = 9491720
