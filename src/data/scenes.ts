/**
 * 演示场景：每个都对照 Figma「02 · 画布页面」里的一个画框，或文件夹里的两份文本节点稿。
 * URL 上 ?scene=<key> 直接打开；从首页工具箱点进来走 ?tool=<key>（见 toolScene）。
 */
import type { Edge } from '@xyflow/react'
import { useCanvas, widthOf, type CNode, type NodeData, type NodeKind } from '../store/canvas'
import { useGenerator, type Draft } from '../store/generator'
import { useUi } from '../store/ui'
import { demoAssets, demoSources, REVERSE_TEXT, type DemoSource } from './demoAssets'
import { media, photos, videos } from './media'
import { BASIC_ACTIONS, tools, PANORAMA, toolByKey, isBasicKey, type EntryKey } from './tools'

export interface SceneDef {
  key: string
  name: string
  /** 对照的设计稿 */
  ref: string
  group: '节点示例' | '连线示例'
}

export const SCENES: SceneDef[] = [
  { key: 'main', name: '主界面 · 选中视频节点', ref: 'Figma 01 / 07', group: '连线示例' },
  { key: 'firstlast', name: '生成面板 · 首尾帧', ref: 'Figma 02', group: '连线示例' },
  { key: 'omni', name: '生成面板 · 全能参考', ref: 'Figma 04', group: '连线示例' },
  { key: 'extend', name: '生成面板 · 延长视频', ref: 'Figma 05', group: '连线示例' },
  { key: 'edit', name: '局部编辑 · 画面标记 + 指定片段', ref: 'Figma 06', group: '连线示例' },
  { key: 'image', name: '图片生成面板', ref: 'Figma 08', group: '连线示例' },
  { key: 't2v', name: '生成面板 · 文生视频', ref: 'Figma 03', group: '节点示例' },
  { key: 'text', name: '文本节点 · 空状态', ref: 'text-node-7a.html', group: '节点示例' },
  { key: 'audio', name: '音频节点 · 空态 / 已生成', ref: 'Figma 02 节点规范', group: '节点示例' },
  { key: 'group', name: '文本节点打组 · 抬升面板', ref: '文本节点打组-1b.html', group: '节点示例' },
  { key: 'empty', name: '空白画布', ref: '—', group: '节点示例' },
]

const node = (kind: NodeKind, id: string, x: number, y: number, data: Partial<NodeData>, extra: Partial<CNode> = {}): CNode => ({
  id, type: kind, position: { x, y },
  style: { width: widthOf(kind, data) },
  data: { name: id, status: data.src || data.text ? 'ready' : 'empty', ...data } as NodeData,
  ...extra,
})
const edge = (source: string, target: string): Edge => ({ id: `e-${source}-${target}`, source, target })
const img = (p: { src: string; w: number; h: number }, name: string): Partial<NodeData> => ({ ...p, name })
const vid = (v: (typeof videos)[keyof typeof videos], name: string): Partial<NodeData> =>
  ({ src: v.src, poster: v.poster, dur: v.dur, w: v.w, h: v.h, name })

// 剧本示例：AI 生成的 Markdown 原文，文本节点按标题 / 正文 / 列表 / 表格分级显示
const SCRIPT_TEXT = `# 借伞的人 大纲

## 1. 故事概览

### 1.1 故事类型
都市情感治愈短片。情感片的核心要素：放大人性脆弱、用具体细节代替说教、靠留白和余韵打动观众。

### 1.2 核心创意
一个专门在城市里归还他人物品的「失物猎人」，五年后才发现自己一直在寻找的失主，其实是当年被她随手帮助过的陌生人——她以为自己在治愈别人，其实她才是被治愈的那个。

### 1.3 节奏规划
慢节奏情感向，靠细节、空镜和情绪留白推进，不追求强情节。

> 她以为自己在治愈别人，其实她才是被治愈的那个。

---

## 2. 人物
- **林雨**：28 岁，失物猎人，习惯照顾别人、不擅长被照顾。
- **陌生人**：五年前雨夜借给她一把伞，从未留下名字。

## 3. 分场
| 场次 | 地点 | 内容 |
| --- | --- | --- |
| 1 | 地铁站 | 雨夜，林雨收到一把旧伞 |
| 2 | 旧书店 | 循着伞柄刻字找到线索 |
| 3 | 天桥 | 与失主重逢，记忆回闪 |

---

## 4. 待办
- [x] 确定主线与人物
- [ ] 补齐第 2 场对白
- [ ] 准备~~晴天~~雨夜参考图`

type Built = { nodes: CNode[]; edges: Edge[]; drafts?: Record<string, Partial<Draft>> }

const builders: Record<string, () => Built> = {
  empty: () => ({ nodes: [], edges: [] }),

  main: () => ({
    nodes: [
      node('image', 'IMGA', 0, 0, img(photos.nightSky, '图片节点1')),
      node('image', 'IMGB', 0, 250, img(photos.snowMountain, '图片节点2')),
      node('video', 'VIDB', 0, 500, vid(videos.livingRoom, '视频节点1')),
      node('video', 'VIDC', 0, 760, { name: '视频节点2' }),
      node('video', 'VIDA', 620, 230, { name: '视频节点3' }, { selected: true }),
      node('video', 'VIDD', 1260, 0, { name: '视频节点4' }),
      node('image', 'IMGC', 1260, 290, { name: '图片节点3' }),
      node('text', 'TXTA', 1260, 580, { name: '文本节点1' }),
      node('text', 'TXTB', 1700, 0, { name: '借伞的人_大纲', text: SCRIPT_TEXT }),
    ],
    edges: [edge('IMGA', 'VIDA'), edge('IMGB', 'VIDA'), edge('VIDB', 'VIDA')],
  }),

  firstlast: () => ({
    nodes: [
      node('image', 'IMGA', 0, 0, img(photos.nightSky, '首帧候选 · 晴朗客厅')),
      node('image', 'IMGB', 0, 260, img(photos.snowMountain, '尾帧候选 · 晴朗客厅')),
      node('video', 'VIDA', 600, 100, { name: '生成节点 · 首尾帧' }, { selected: true }),
    ],
    edges: [edge('IMGA', 'VIDA'), edge('IMGB', 'VIDA')],
  }),

  t2v: () => ({
    nodes: [node('video', 'VIDA', 0, 0, { name: '生成节点 · 文生视频' }, { selected: true })],
    edges: [],
  }),

  omni: () => ({
    nodes: [
      node('video', 'VIDB', 0, 0, vid(videos.livingRoom, '5.1s 横版 · 编辑视频默认源')),
      node('video', 'VIDC', 0, 250, vid(videos.kitten, '5.1s 竖版 · 同一段视频全能参考')),
      node('image', 'IMGA', 0, 620, img(photos.mistMountain, '参考图 4 · 横版')),
      node('video', 'VIDA', 640, 260, { name: '生成节点 · 全能参考' }, { selected: true }),
    ],
    edges: [edge('VIDB', 'VIDA'), edge('VIDC', 'VIDA'), edge('IMGA', 'VIDA')],
  }),

  extend: () => ({
    nodes: [
      node('video', 'VIDB', 0, 0, vid(videos.livingRoom, '5.1s 横版 · 编辑视频默认源')),
      node('video', 'VIDA', 700, 20, { name: '生成节点 · 延长视频' }, { selected: true }),
    ],
    edges: [edge('VIDB', 'VIDA')],
  }),

  edit: () => ({
    nodes: [
      node('video', 'VIDB', 0, 0, vid(videos.livingRoom, '客厅沙发')),
      node('video', 'VIDA', 620, 0, { ...vid(videos.livingRoom, '编辑视频1'), focus: 'edit', via: { source: 'VIDB', op: '编辑视频' } }, { selected: true }),
    ],
    edges: [edge('VIDB', 'VIDA')],
    drafts: { VIDA: { prompt: '把 [视频] 中 [00:00-00:04] 里的 [00:02] 的沙发换成深棕色皮质，保留原有光线', range: [0, 0.8] } },
  }),

  image: () => ({
    nodes: [
      node('image', 'IMGA', 0, 0, img(photos.mistMountain, '图片节点1')),
      node('image', 'IMGB', 0, 260, img(photos.lakeTree, '图片节点2')),
      node('image', 'IMGC', 640, 90, { name: '图片节点3' }, { selected: true }),
    ],
    edges: [edge('IMGA', 'IMGC'), edge('IMGB', 'IMGC')],
  }),

  text: () => ({
    nodes: [node('text', 'TXTA', 0, 0, { name: '文本节点1' }, { selected: true })],
    edges: [],
  }),

  audio: () => ({
    nodes: [
      node('audio', 'AUDA', 0, 0, { name: '音频节点1' }, { selected: true }),
      node('audio', 'AUDB', 480, 0, { name: '旁白 · 开场', status: 'ready', dur: 6.4, label: 'AI生成' }),
    ],
    edges: [],
  }),

  group: () => {
    const three = demoAssets.three_view.result!
    const b = demoSources.b
    return {
      nodes: [
        node('group', 'GRPA', 0, 0, { name: '角色三视图示例', color: null }, { style: { width: 1180, height: 440 }, selected: true }),
        node('text', 'TXTA', 40, 60, {
          name: '使用说明',
          text: '这是「角色三视图」的示例：一张角色图生成正面、侧面、背面。用自己的图：选中角色图，点「工具箱」→「角色三视图生成」或「人脸三视图」，确认后生成。',
        }, { parentId: 'GRPA' }),
        node('image', 'IMGA', 440, 60, { ...img({ src: b.src, w: b.w, h: b.h }, '图片节点1') }, { parentId: 'GRPA' }),
        node('image', 'IMGB', 760, 60, { ...img({ src: three.src, w: three.w, h: three.h }, '图片节点1 – 角色三视图'), label: 'AI生成' }, { parentId: 'GRPA' }),
      ],
      edges: [edge('IMGA', 'IMGB')],
    }
  },
}

function apply({ nodes, edges, drafts }: Built) {
  useGenerator.getState().reset()
  useUi.getState().closeToolbox()
  useCanvas.getState().setAll(nodes, edges)
  Object.entries(drafts ?? {}).forEach(([id, p]) => useGenerator.getState().patch(id, p))
}

let toolboxLoaded = false

export function loadScene(key: string) {
  toolboxLoaded = false
  apply((builders[key] ?? builders.main)())
}

/**
 * 做好的功能示例（照用户给的线框）：一个「X示例」分组，左边「使用说明」文本节点，右边 原图 → 结果，线上标出动作。
 */
interface Example {
  title: string
  intro: string
  source: DemoSource
  result: (srcName: string) => { kind: NodeKind; data: Partial<NodeData> }
}

const EXAMPLES: Record<'reverse' | 'cutout', Example> = {
  reverse: {
    title: '反推',
    intro: '这是「反推」的示例：把一张图片反推成文生图提示词（结构化提示词 + 完整提示词 + 相机参数），结果放进右边新的文本节点，可以直接拿去生成或改写。\n\n用自己的图：选中图片，点上方工具栏「反推」（✦4），右边会长出一个文本节点。',
    source: demoSources.a,
    result: (n) => ({ kind: 'text', data: { name: `${n} - 反推提示词`, text: REVERSE_TEXT } }),
  },
  cutout: {
    title: '抠图',
    intro: '这是「抠图」的示例：左边是原图，右边是去掉背景后的透明底图片，人物边缘和半透明披风都保留。\n\n用自己的图：选中图片，点上方工具栏「抠图」（✦20），右边会生成一个新的图片节点。',
    source: demoSources.g,
    result: (n) => {
      const r = demoAssets.抠图.result!
      return { kind: 'image', data: { name: `${n} - 抠图`, src: r.src, w: r.w, h: r.h, alpha: true, label: 'AI生成' } }
    },
  },
}

const TEXT_H = 300
export const exampleGroupId = (key: EntryKey) => `example-${key}`

function exampleScene(key: EntryKey, index: number): Built {
  const ex = exampleFor(key)
  const pad = 40, top = 64, gap = 120
  const srcData = img(ex.source, '图片节点1')
  const srcW = widthOf('image', srcData)
  const res = ex.result('图片节点1')
  const resW = widthOf(res.kind, res.data)
  const h = (kind: NodeKind, d: Partial<NodeData>, w: number) => (kind === 'text' ? TEXT_H : Math.round(w * (d.h! / d.w!)))
  const srcX = pad + 340 + gap
  const resX = srcX + srcW + gap
  const G = exampleGroupId(key)
  const src = `${G}-source`, result = `${G}-result`
  return {
    nodes: [
      node('group', G, (index % 3) * 1750, Math.floor(index / 3) * 700, { name: `${ex.title}示例`, color: null }, {
        style: { width: resX + resW + pad, height: top + Math.max(TEXT_H, h('image', srcData, srcW), h(res.kind, res.data, resW)) + pad },
      }),
      node('text', `${G}-intro`, pad, top, { name: '使用说明', text: ex.intro }, { parentId: G }),
      node('image', src, srcX, top, srcData, { parentId: G }),
      node(res.kind, result, resX, top, { ...res.data, via: { source: src, op: ex.title } }, { parentId: G }),
    ],
    edges: [edge(src, result)],
  }
}

/** 首页入口统一展示已经完成的示例，再由用户选择是否在原图上试用。 */
function exampleFor(key: EntryKey): Example {
  if (key === 'reverse' || key === 'cutout') {
    return EXAMPLES[key]
  }
  if (isBasicKey(key)) {
    const action = BASIC_ACTIONS.find(a => a.key === key)!
    const frame = { w: 960, h: 540 }
    return {
      title: action.name,
      intro: action.description + '。左侧为示例视频的原始画面，右侧为处理结果。',
      source: { ...frame, src: media(`toolbox/examples/${key}-before.webp`), name: action.name + '原图' },
      result: name => ({
        kind: 'image',
        data: { ...frame, src: demoAssets[action.name].poster, name: name + ' - ' + action.name },
      }),
    }
  }
  const asset = demoAssets[key]
  const tool = toolByKey(key)
  const title = tool?.title ?? PANORAMA.name
  const source = demoSources[asset.source]
  const steps = tool
    ? `选中图片，打开「工具箱」，选择「${tool.name}」并确认参数。${tool.type === 'node' ? '在新节点下方补充提示词，再点生成。' : '点击生成，结果会出现在右侧。'}`
    : '选中场景图，点击上方工具栏的「720全景」。'
  return {
    title, source,
    intro: `${tool?.description ?? PANORAMA.description}。本例使用「${source.name}」，沿连线可查看处理结果。\n\n用自己的图：${steps}`,
    result: (name) => ({
      kind: 'image',
      data: { ...asset.result, name: `${name} - ${title}`, label: 'AI生成', grid: tool?.layout, panorama: key === 'panorama' },
    }),
  }
}

export function loadToolboxCanvas() {
  if (toolboxLoaded) return
  const groups = [...BASIC_ACTIONS, ...tools, PANORAMA].map(({ key }, index) => exampleScene(key, index))
  const script = node('text', 'script-demo', -480, 0, { name: '借伞的人_大纲', text: SCRIPT_TEXT })
  apply({ nodes: [script, ...groups.flatMap((group) => group.nodes)], edges: groups.flatMap((group) => group.edges) })
  toolboxLoaded = true
}
