/**
 * 工具箱演示素材 —— 对照「工具箱功能更新/demo/src/data/demoAssets.ts」：
 * 每个工具配一段示例视频 + 封面，以及一张建议的源图；源图对得上时有真实结果图，否则出「示意」。
 */
import { media } from './media'
import type { BasicKey, EntryKey } from './tools'

export type SourceKey = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g'
export interface DemoSource { src: string; name: string; w: number; h: number }

export const demoSources: Record<SourceKey, DemoSource> = {
  a: { src: media('toolbox/sources/source-a-street.webp'), name: '林荫街人物', w: 1600, h: 900 },
  b: { src: media('toolbox/sources/source-b-character.webp'), name: '角色立绘', w: 1024, h: 1536 },
  c: { src: media('toolbox/sources/source-c-portrait.webp'), name: '人像特写', w: 1122, h: 1402 },
  d: { src: media('toolbox/sources/source-d-cafe.webp'), name: '咖啡馆空镜', w: 1600, h: 900 },
  e: { src: media('toolbox/sources/source-e-keyboard.webp'), name: '键盘产品', w: 1600, h: 900 },
  f: { src: media('toolbox/sources/source-f-wash.webp'), name: '待洗动漫图', w: 1600, h: 900 },
  // 抠图示例的原图：取自「画布工具箱素材_2026-11-25/03_左右对比图片/角色抠图前后对比.png」左半
  g: { src: media('toolbox/examples/cutout-before.webp'), name: '角色立绘', w: 827, h: 941 },
}

export interface DemoResult { src: string; w: number; h: number; alpha?: boolean }
export interface DemoAsset { video: string; poster: string; source: SourceKey; result?: DemoResult }

const vid = (k: string) => ({ video: media(`toolbox/videos/video-${k}.mp4`), poster: media(`toolbox/videos/poster-${k}.webp`) })
const res = (k: string, w: number, h: number): DemoResult => ({ src: media(`toolbox/results/result-${k}.webp`), w, h })

/** 工具箱工具 + 节点工具栏动作（反推 / 抠图 / … / 720全景）共用一份 */
export type AssetKey = Exclude<EntryKey, BasicKey> | '反推' | '抠图' | '擦除' | '重绘' | '打光' | '通用洗图' | '白模动漫洗图' | '法线人物洗图'

export const demoAssets: Record<AssetKey, DemoAsset> & Record<Exclude<EntryKey, BasicKey>, DemoAsset & { result: DemoResult }> = {
  反推: { ...vid('reverse'), source: 'a' },
  // 对比图右半 + 左半求出的人物轮廓 → 透明底
  抠图: { ...vid('cutout'), source: 'g', result: { src: media('toolbox/examples/cutout-after.webp'), w: 827, h: 941, alpha: true } },
  擦除: { ...vid('erase'), source: 'a' },
  重绘: { ...vid('repaint'), source: 'a' },
  打光: { ...vid('relight'), source: 'a' },
  通用洗图: { ...vid('wash-general'), source: 'f' },
  白模动漫洗图: { ...vid('wash-clay'), source: 'f' },
  法线人物洗图: { ...vid('wash-normal'), source: 'f' },
  panorama: { ...vid('panorama'), source: 'd', result: res('panorama', 830, 366) },
  multi_cam_grid: { ...vid('multi_cam_grid'), source: 'a', result: res('multi_cam_grid', 830, 941) },
  storyboard_grid: { ...vid('storyboard_grid'), source: 'a', result: res('storyboard_grid', 830, 941) },
  storyboard_25: { ...vid('storyboard_25'), source: 'a', result: res('storyboard_25', 830, 941) },
  storyboard: { ...vid('storyboard'), source: 'a', result: res('storyboard', 822, 713) },
  scheduling_storyboard: { ...vid('scheduling_storyboard'), source: 'a', result: res('scheduling_storyboard', 826, 711) },
  three_view: { ...vid('three_view'), source: 'b', result: res('three_view', 830, 941) },
  face_three_view: { ...vid('face_three_view'), source: 'c', result: res('face_three_view', 830, 941) },
  character: { ...vid('character'), source: 'b', result: res('character', 794, 565) },
  scene: { ...vid('scene'), source: 'd', result: res('scene', 817, 515) },
  product: { ...vid('product'), source: 'e', result: res('product', 816, 522) },
  portrait_texture: { ...vid('portrait_texture'), source: 'c', result: res('portrait_texture', 835, 941) },
  cinematic_lighting: { ...vid('cinematic_lighting'), source: 'a', result: res('cinematic_lighting', 835, 941) },
  evolve_backward_10: { ...vid('evolve_backward_10'), source: 'a', result: res('evolve_backward_10', 835, 941) },
  evolve_backward: { ...vid('evolve_backward'), source: 'a', result: res('evolve_backward', 835, 941) },
  evolve_forward: { ...vid('evolve_forward'), source: 'a', result: res('evolve_forward', 835, 941) },
  evolve_forward_15: { ...vid('evolve_forward_15'), source: 'a', result: res('evolve_forward_15', 835, 941) },
}

/** 源图对得上时返回真实结果图，否则 undefined（调用方出「示意」） */
export function matchingResult(key: AssetKey, sourceSrc?: string): DemoResult | undefined {
  const a = demoAssets[key]
  return a.result && sourceSrc === demoSources[a.source].src ? a.result : undefined
}

/** 反推示例的结果文本：照演示视频（make_all.py 的 REV_ROWS / REV_FULL）对林荫街人物图的反推 */
export const REVERSE_TEXT = `一、结构化提示词
主体：年轻女性，长发微卷，微笑行走，白衬衫与米色长裤
空间结构：纵深街道，两侧建筑与等距树列形成透视
构图与镜头：35mm 平视，中心构图，全身完整
场景环境：梧桐林荫步行街，现代建筑立面，绿植花坛
光影：柔和日光，树影斑驳，光线自然均匀
色彩：自然暖色，绿树、米色建筑与服装协调
材质纹理：石材铺地与立面、棉质衬衫与西装面料、皮质包包
画面风格：电影写实，清新自然，生活化质感

二、完整提示词
一位年轻女性在梧桐林荫的现代步行街上微笑行走，长发微卷，穿白色衬衫与米色高腰长裤，肩背棕色包包。街道两侧为石材建筑与绿植花坛，树影斑驳，柔和日光，自然暖色，电影写实风格。

三、相机参数
35mm 定焦，光圈 f/4，快门 1/500s，ISO 100`
