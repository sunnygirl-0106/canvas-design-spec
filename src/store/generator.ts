/**
 * 生成面板草稿：每个节点一份（模式 / 模型 / 参数 / 提示词）。
 * 视频节点的模式默认由上游连线推断，用户手动切过之后以手动为准。
 */
import { create } from 'zustand'
import type { Edge } from '@xyflow/react'
import { upstreamOf, type CNode } from './canvas'

export type VideoMode = 'edit' | 'firstlast' | 'omni' | 'extend' | 't2v'
export const VIDEO_MODES: { key: VideoMode; name: string }[] = [
  { key: 'edit', name: '编辑视频' },
  { key: 'extend', name: '延长视频' },
  { key: 'firstlast', name: '首尾帧' },
  { key: 'omni', name: '全能参考' },
  { key: 't2v', name: '文生视频' },
]
export const MODE_PLACEHOLDER: Record<VideoMode, string> = {
  edit: '描述你想要修改的内容，留空将按原视频重新生成',
  extend: '描述延长部分的画面与动作，留空将自动延续原视频 5s',
  firstlast: '描述从首帧到尾帧之间发生的变化',
  omni: '描述你想要生成的画面，输入 @ 引用参考素材',
  t2v: '描述你想要生成的画面',
}

export interface Draft {
  mode?: VideoMode
  prompt: string
  videoModel: string
  res: string
  dur: string
  ratio: string
  audio: boolean
  imageModel: string
  imgSize: string
  imgRatio: string
  imgCount: number
  textModel: string
  /** 音频：型号 / 音色 */
  audioModel: string
  voice: string
  /** 首尾帧交换 */
  swapped: boolean
  /** 局部编辑：指定片段 */
  segment: boolean
  range: [number, number]
  brush: 'box' | 'pen'
}

export const defaultDraft = (): Draft => ({
  prompt: '', videoModel: 'seedance-2.5', res: '720p', dur: '5s', ratio: '16:9', audio: true,
  imageModel: 'gemini-3-pro-image-preview', imgSize: '1K', imgRatio: '16:9', imgCount: 1,
  textModel: 'gemini-3.1-pro',
  audioModel: 'speech-2.8-hd', voice: 'male-qn-qingse',
  swapped: false, segment: true, range: [0, 0.8], brush: 'box',
})

interface GenState {
  map: Record<string, Draft>
  get: (id: string) => Draft
  patch: (id: string, p: Partial<Draft>) => void
  reset: () => void
}

export const useGenerator = create<GenState>((set, get) => ({
  map: {},
  get: (id) => get().map[id] ?? defaultDraft(),
  patch: (id, p) => set({ map: { ...get().map, [id]: { ...get().get(id), ...p } } }),
  reset: () => set({ map: {} }),
}))

/** 按上游素材推断视频模式：一段视频 → 编辑（只有它 → 延长）；多段视频 / 混合素材 → 全能参考；两张图 → 首尾帧；有其它素材 → 全能参考；空 → 文生视频 */
export function inferMode(id: string, nodes: CNode[], edges: Edge[]): VideoMode {
  const self = nodes.find((n) => n.id === id)
  const up = upstreamOf(id, nodes, edges).filter((n) => n.data.status === 'ready')
  const vids = up.filter((n) => n.type === 'video')
  const imgs = up.filter((n) => n.type === 'image')
  if (self?.data.focus) return 'edit'
  if (vids.length === 1 && up.length === 1) return 'extend'
  if (vids.length === 1) return 'edit'
  if (imgs.length === 2 && up.length === 2) return 'firstlast'
  if (up.length) return 'omni'
  return 't2v'
}

/** 哪些模式在当前上游条件下可选 */
export function availableModes(id: string, nodes: CNode[], edges: Edge[]): VideoMode[] {
  const self = nodes.find((n) => n.id === id)
  const up = upstreamOf(id, nodes, edges).filter((n) => n.data.status === 'ready')
  const vids = up.filter((n) => n.type === 'video').length
  const imgs = up.filter((n) => n.type === 'image').length
  if (self?.data.focus) return ['edit']
  const out: VideoMode[] = []
  if (vids) out.push('edit', 'extend')
  if (imgs === 2) out.push('firstlast')
  if (up.length) out.push('omni')
  out.push('t2v')
  return out
}

/** 组件里读草稿用这个：没有草稿时返回同一个默认对象（selector 必须返回稳定引用） */
const EMPTY = defaultDraft()
export const useDraft = (id: string) => useGenerator((s) => s.map[id] ?? EMPTY)
