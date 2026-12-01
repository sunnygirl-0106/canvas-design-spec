import { useEffect, useRef, useState } from 'react'
import {
  Box, BriefcaseBusiness, ChevronDown, Crop, Download, Eraser, Eye, FilePenLine, Globe, Grid3X3,
  Pencil, RotateCcw, Scissors, Sparkles, Sun, Undo2, UserRound, type LucideIcon,
} from 'lucide-react'
import { useCanvas } from '../store/canvas'
import { notBuilt, useUi } from '../store/ui'
import { demoAssets, demoSources, matchingResult, REVERSE_TEXT, type AssetKey } from '../data/demoAssets'
import { useDismiss } from '../canvas/hooks'
import ToolboxMenu from '../toolbox/ToolboxMenu'
import PreviewVideo from '../toolbox/PreviewVideo'

/** 六个带说明卡的动作（文案、价格照工具箱 demo 的 cards） */
const CARDS: Record<string, { desc: string; price?: number; hint: string }> = {
  反推: { desc: '把图片反推成文生图提示词，结果放进新的文本节点', price: 4, hint: '点击开始' },
  抠图: { desc: '去掉背景，生成透明底图片', price: 20, hint: '点击开始' },
  擦除: { desc: '涂抹要去掉的物体，自动补全背景', hint: '点击涂抹' },
  重绘: { desc: '涂抹一块区域并写描述，只重画这块', hint: '点击涂抹' },
  打光: { desc: '只改变光线，构图和人物不变', hint: '点击设置' },
  '720全景': { desc: '把场景图转成 720 全景图', price: 120, hint: '点击创建' },
}
const LEADING: { name: string; icon: LucideIcon }[] = [
  { name: '反推', icon: Undo2 }, { name: '抠图', icon: Scissors }, { name: '擦除', icon: Eraser },
  { name: '重绘', icon: Pencil }, { name: '打光', icon: Sun },
]
const WASH: { name: AssetKey; icon: LucideIcon; desc: string }[] = [
  { name: '通用洗图', icon: Sparkles, desc: '统一画风与质感，适合 AI 图批量洗成同一套风格' },
  { name: '白模动漫洗图', icon: Box, desc: '把白模 / 3D 渲染洗成动漫风格画面' },
  { name: '法线人物洗图', icon: UserRound, desc: '依据法线图保留人物结构，重新生成质感' },
]
const TAIL: { name: string; icon: LucideIcon }[] = [
  { name: '裁剪', icon: Crop }, { name: '宫格切分', icon: Grid3X3 }, { name: '旋转镜像', icon: RotateCcw },
  { name: '标注', icon: FilePenLine }, { name: '下载', icon: Download }, { name: '预览', icon: Eye },
]

/** 示意结果用的滤镜：一眼看得出「改过了」，但不是真结果 */
const HINT_FILTER: Record<string, string> = {
  抠图: 'contrast(1.1) saturate(1.1) drop-shadow(0 0 0 transparent)',
  通用洗图: 'saturate(1.35) contrast(1.05)',
  白模动漫洗图: 'grayscale(.6) contrast(1.2) brightness(1.1)',
  法线人物洗图: 'hue-rotate(200deg) saturate(1.6)',
  '720全景': 'saturate(1.15)',
}

/**
 * 图片节点上方工具栏 —— 按钮排布照工具箱 demo 的 NodeToolbar，样式换成画布的玻璃药丸。
 * 真正能用的：反推（出文本节点）、抠图 / 洗图 / 720全景（出示意或真实结果）、工具箱（完整流程）；其余点了提示「只做了样式」。
 */
export default function ImageToolbar({ id }: { id: string }) {
  const toolbox = useUi((s) => s.toolbox)
  const open = toolbox?.nodeId === id
  const [hover, setHover] = useState<string>()
  const [wash, setWash] = useState(false)
  const [washMode, setWashMode] = useState(WASH[0])
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  useDismiss(ref, (reason) => {
    const ui = useUi.getState()
    if (reason === 'escape' && ui.toolbox?.tool) ui.openToolbox(id)
    else { ui.closeToolbox(); setWash(false); setHover(undefined) }
  }, open || wash)

  const enter = (name: string) => { clearTimeout(timer.current); timer.current = setTimeout(() => { setWash(false); setHover(name) }, 250) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { setHover(undefined); setWash(false) }, 140) }
  const keep = () => clearTimeout(timer.current)

  const act = (name: string) => {
    setHover(undefined); setWash(false); useUi.getState().closeToolbox()
    const c = useCanvas.getState()
    const src = c.nodes.find((n) => n.id === id)
    if (!src) return
    if (name === '反推') {
      const t = c.spawnRight(id, 'text', { name: `${src.data.name} - 反推提示词` })
      // 林荫街人物图有真实的反推结果，其余图给一段通用示意
      const text = src.data.src === demoSources.a.src ? REVERSE_TEXT
        : '电影感写实摄影，柔和自然光，主体清晰居中，浅景深，背景适度虚化，35mm 镜头，暖色调，细腻胶片颗粒。'
      c.fakeGenerate(t, { text }, 1600)
      return
    }
    if (name === '720全景') {
      const real = matchingResult('panorama', src.data.src)
      const n = c.spawnRight(id, 'image', { name: `${src.data.name} - 720全景`, panorama: true, w: 2, h: 1 })
      c.fakeGenerate(n, real ? { src: real.src, w: real.w, h: real.h, label: 'AI生成' } : { src: src.data.src, w: 2, h: 1, label: '示意', filter: HINT_FILTER['720全景'] })
      return
    }
    if (name === '抠图') {
      const real = matchingResult('抠图', src.data.src)
      const n = c.spawnRight(id, 'image', { name: `${src.data.name} - 抠图`, w: src.data.w, h: src.data.h })
      c.fakeGenerate(n, real ? { src: real.src, w: real.w, h: real.h, alpha: true, label: 'AI生成' } : { src: src.data.src, w: src.data.w, h: src.data.h, label: '示意', filter: HINT_FILTER[name] })
      return
    }
    if (WASH.some((w) => w.name === name)) {
      const n = c.spawnRight(id, 'image', { name: `${src.data.name} - ${name}`, w: src.data.w, h: src.data.h })
      c.fakeGenerate(n, { src: src.data.src, w: src.data.w, h: src.data.h, label: '示意', filter: HINT_FILTER[name] })
      return
    }
    notBuilt(name)
  }

  const card = hover ? CARDS[hover] : undefined
  return (
    <div className="itb-anchor nodrag nowheel" ref={ref}>
      <div className="vtool-ring">
        <div className="vtool itool" role="toolbar" aria-label="图片操作栏">
          {LEADING.map(({ name, icon: Icon }) => (
            <button key={name} onMouseEnter={() => enter(name)} onMouseLeave={leave} onClick={() => act(name)}>
              <Icon size={15} />{name}
            </button>
          ))}
          <button aria-expanded={wash} onMouseEnter={() => { keep(); setHover(undefined); setWash(true) }} onMouseLeave={leave}
            onClick={() => setWash(!wash)}>
            <Sparkles size={15} />洗图<i className="itool-caret"><ChevronDown size={11} /></i>
          </button>
          <button onMouseEnter={() => enter('720全景')} onMouseLeave={leave} onClick={() => act('720全景')}>
            <Globe size={15} />720全景
          </button>
          <button aria-expanded={open} className={open ? 'on' : ''}
            onClick={() => { setHover(undefined); setWash(false); open ? useUi.getState().closeToolbox() : useUi.getState().openToolbox(id) }}>
            <BriefcaseBusiness size={15} />工具箱<i className="itool-caret"><ChevronDown size={11} /></i>
          </button>
          <i className="itool-sep" />
          {TAIL.map(({ name, icon: Icon }) => (
            <button key={name} className="ic" title={name} aria-label={name} onClick={() => act(name)}><Icon size={15} /></button>
          ))}
        </div>
      </div>

      {card && hover && (
        <div className="overlay hover-card" onMouseEnter={keep} onMouseLeave={leave}>
          <h4>{hover}</h4>
          <PreviewVideo asset={demoAssets[hover as AssetKey]} />
          <p>{card.desc}</p>
          <footer><b>{card.price !== undefined ? `✦ ${card.price}` : ''}</b><span>{card.hint}</span></footer>
        </div>
      )}
      {wash && (
        <div className="overlay hover-card wash" onMouseEnter={keep} onMouseLeave={leave}>
          <div className="wash-modes">
            {WASH.map((w) => (
              <button key={w.name} aria-pressed={w.name === washMode.name} onMouseEnter={() => setWashMode(w)} onClick={() => act(w.name)}>
                <w.icon size={14} />{w.name}
              </button>
            ))}
          </div>
          <PreviewVideo asset={demoAssets[washMode.name]} />
          <p>{washMode.desc}</p>
          <footer><b>✦ 120</b><span>点击模式即开始洗图</span></footer>
        </div>
      )}
      {open && <ToolboxMenu nodeId={id} />}
    </div>
  )
}
