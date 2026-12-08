/** 各类节点的模型清单。视频模型照 Figma「07 模型选择浮层」，图片模型沿用工具箱 demo。 */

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

/* ─────────────── 音频（语音合成） ─────────────── */
export interface AudioModel { id: string; name: string; spec?: string; price: number; recommended?: boolean }
export const audioModels: AudioModel[] = [
  { id: 'speech-2.8-hd', name: 'Minimax Speech2.8 HD', spec: '高保真音质、丰富情绪表现力与多语种支持', price: 77 },
  { id: 'speech-2.8-turbo', name: 'Minimax Speech2.8 Turbo', spec: '低延迟、性价比高，适合大批量配音', price: 40 },
]
export const audioModelById = (id: string) => audioModels.find((m) => m.id === id) ?? audioModels[0]

/** 默认音色（面板上只展示，不在原型里切换） */
export const voices = [{ id: 'male-qn-qingse', name: '青涩青年(男)' }]
export const voiceById = (id: string) => voices.find((v) => v.id === id) ?? voices[0]

/** 停顿：插进台词的是 <#秒数#> */
export const PAUSES = ['0.25', '0.5', '1.0', '1.5']
/** 语气词：菜单和插进台词的都是中文 */
export const INTERJECTIONS = ['笑声', '轻笑', '咳嗽', '清嗓子', '呻吟', '换气', '喘气', '吸气', '呼气', '倒吸气', '吸鼻子', '叹气', '哼', '咂嘴', '哼唱', '嗯', '喷嚏']

/** 账户余额（演示用常量） */
export const BALANCE = 9491720
