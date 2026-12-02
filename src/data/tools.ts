/**
 * 工具箱清单 —— 移植自「工具箱功能更新/demo/src/data/tools.ts」，只收录那份 demo 里真正跑通的 16 个工具。
 * 720全景 在 demo 里是节点工具栏上的独立动作（不在工具箱菜单里），首页悬浮窗把它单列出来。
 */
import {
  Undo2, Scissors, Eraser, Pencil, Sun, Sparkles, Aperture, BookOpen, Box, Clapperboard, Film, Globe, History, IdCard, LayoutPanelTop,
  Mountain, ScanFace, SlidersHorizontal, UserRound, Video, type LucideIcon,
} from 'lucide-react'

export type ToolKey =
  | 'multi_cam_grid' | 'storyboard_grid' | 'storyboard_25' | 'storyboard' | 'scheduling_storyboard'
  | 'three_view' | 'face_three_view' | 'character' | 'scene' | 'product'
  | 'portrait_texture' | 'cinematic_lighting'
  | 'evolve_backward_10' | 'evolve_backward' | 'evolve_forward' | 'evolve_forward_15'

export type ToolGroup = '分镜' | '设定图' | '画质光影' | '画面推演'
export const TOOL_GROUPS: ToolGroup[] = ['分镜', '设定图', '画质光影', '画面推演']

export type Feature = 'design' | 'story' | 'portrait' | 'lighting'

export interface Tool {
  key: ToolKey
  name: string
  /** 结果节点 / 参数页标题里用的名字 */
  title: string
  group: ToolGroup
  /** one：参数页点生成即出结果；node：先建一个空节点，在底部提示词面板里补充后再生成 */
  type: 'one' | 'node'
  description: string
  placeholder?: string
  feature?: Feature
  /** 宫格边长（3 = 九宫格，5 = 25 宫格） */
  layout?: number
  ratioMode?: 'orientation' | 'follow' | 'fixed'
  fixedRatio?: string
  beta?: boolean
  icon: LucideIcon
}

const designTool = (key: 'character' | 'scene' | 'product', name: string, description: string, icon: LucideIcon): Tool => ({
  key, name, title: name, group: '设定图', type: 'node', feature: 'design', description, icon,
  placeholder: `点击生成，直接基于当前图像生成完整的${name}；支持输入@引用素材，通过输入文本/参考图生成。`,
})

const evolveTool = (key: ToolKey, name: string, sec: number, before: boolean): Tool => ({
  key, name, title: `画面推演-${name}`, group: '画面推演', type: 'one', ratioMode: 'follow', icon: History,
  description: `推演同一镜头 ${sec} 秒${before ? '前' : '后'}的画面，机位和场景不变`,
})

export const tools: Tool[] = [
  { key: 'multi_cam_grid', name: '多机位九宫格', title: '多机位九宫格', group: '分镜', type: 'one', icon: Video,
    description: '一张图生成同一画面的 9 个机位，出一张 3×3 拼图', layout: 3, ratioMode: 'orientation' },
  { key: 'storyboard_grid', name: '剧情推演九宫格', title: '剧情推演九宫格', group: '分镜', type: 'one', icon: BookOpen,
    description: '按剧情往后推演 9 个画面，出一张 3×3 拼图', layout: 3, ratioMode: 'orientation' },
  { key: 'storyboard_25', name: '25宫格连贯分镜', title: '25宫格连贯分镜', group: '分镜', type: 'one', icon: Film, beta: true,
    description: '生成 25 格连贯分镜，出一张 5×5 拼图', layout: 5, ratioMode: 'orientation' },
  { key: 'storyboard', name: '故事板', title: '故事板', group: '分镜', type: 'node', feature: 'story', icon: LayoutPanelTop,
    description: '输入一段剧情，生成 4–8 格横版故事板',
    placeholder: '描述一个 10-15秒内能演完的小剧情片段，系统会整理为 4-8个连续分镜，内容过长时会自动提炼关键剧情。提供角色三视图、美术设定图及准确的需求描述，生成效果会更好。' },
  { key: 'scheduling_storyboard', name: '调度故事板', title: '调度故事板', group: '分镜', type: 'node', feature: 'story', icon: Clapperboard,
    description: '输入一段剧情，生成带走位和机位的手绘调度分镜',
    placeholder: '描述一个 10-15 秒内能演完的小剧情片段。可补充角色、场景、道具、动作过程、走位、对白或参考图，系统会整理为 4-6 个中文调度分镜手绘版' },
  { key: 'three_view', name: '角色三视图生成', title: '角色三视图', group: '设定图', type: 'one', icon: UserRound,
    description: '生成角色的正面、侧面、背面参考图', ratioMode: 'fixed', fixedRatio: '4:3' },
  { key: 'face_three_view', name: '人脸三视图', title: '人脸三视图', group: '设定图', type: 'one', icon: ScanFace,
    description: '生成同一张脸的多角度参考图', ratioMode: 'fixed', fixedRatio: '16:9' },
  designTool('character', '角色设定图', '生成角色的三视图、表情、服装和道具设定', IdCard),
  designTool('scene', '场景设定图', '生成同一场景的多视角、材质和氛围设定', Mountain),
  designTool('product', '产品设定图', '生成产品的多角度、细节和结构爆炸图', Box),
  { key: 'portrait_texture', name: '人像质感调节', title: '人像质感调节', group: '画质光影', type: 'one', feature: 'portrait', icon: SlidersHorizontal,
    description: '让人像的皮肤和质感更真实', ratioMode: 'follow' },
  { key: 'cinematic_lighting', name: '电影级光影校正', title: '电影级光影校正', group: '画质光影', type: 'node', feature: 'lighting', icon: Aperture,
    description: '把画面光影校正成电影级质感，内容和构图不变', ratioMode: 'follow',
    placeholder: '点击生成，直接对当前图像进行电影级光影校正、景别视角；支持输入@引用素材，通过输入文本/参考图生成。' },
  evolveTool('evolve_backward_10', '10秒前', 10, true),
  evolveTool('evolve_backward', '5秒前', 5, true),
  evolveTool('evolve_forward', '3秒后', 3, false),
  evolveTool('evolve_forward_15', '15秒后', 15, false),
]

export const toolByKey = (key: string): Tool | undefined => tools.find((t) => t.key === key)
export const isToolKey = (key: string): key is ToolKey => tools.some((t) => t.key === key)

/** 首页悬浮窗额外列出的 720全景（画布上它是节点工具栏的一个动作） */
export const PANORAMA = {
  key: 'panorama' as const,
  name: '720全景',
  description: '把一张场景图变成可环视的全景图',
  icon: Globe,
}

/** 图片节点工具栏上的基础动作（反推 / 抠图 …），首页悬浮窗也列出来，点进去看做好的示例 */
export const BASIC_ACTIONS = [
  { key: 'reverse', icon: Undo2, name: '反推', description: '把图片反推成文生图提示词，结果放进新的文本节点' },
  { key: 'cutout', icon: Scissors, name: '抠图', description: '去掉背景，生成透明底图片' },
  { key: 'erase', name: '擦除', icon: Eraser, description: '移除画面中的物体，补全背景' },
  { key: 'repaint', name: '重绘', icon: Pencil, description: '按描述重绘选定区域' },
  { key: 'relight', name: '打光', icon: Sun, description: '调整画面光线，保留人物和构图' },
  { key: 'wash-general', name: '通用洗图', icon: Sparkles, description: '统一画面的风格与质感' },
  { key: 'wash-clay', name: '白模动漫洗图', icon: Box, description: '把白模渲染成动漫风格画面' },
  { key: 'wash-normal', name: '法线人物洗图', icon: UserRound, description: '依据法线图重建人物光影与质感' },
] as const
export type BasicKey = (typeof BASIC_ACTIONS)[number]['key']

export type EntryKey = ToolKey | typeof PANORAMA.key | BasicKey
export const isBasicKey = (key: string): key is BasicKey => BASIC_ACTIONS.some(a => a.key === key)
export const isEntryKey = (key: string): key is EntryKey =>
  isToolKey(key) || key === PANORAMA.key || isBasicKey(key)

export const ordinaryPlaceholder = '描述你想要生成的图片，输入 @ 引用素材'
export const cameraHint = (tool: Tool) =>
  tool.feature === 'design' ? '设定图模式下不可调整摄像机参数'
    : tool.feature === 'lighting' ? '电影级光影校正模式下不可调整摄像机参数'
      : '故事板工具模式下不可调整摄像机参数'
