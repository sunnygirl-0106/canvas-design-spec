import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleHelp, Headphones, House, Library, Menu, Orbit, Palette, Plus, Film, SlidersHorizontal, SquarePlay, Workflow } from 'lucide-react'
import { media, photos } from '../data/media'
import ToolboxFlyout from './ToolboxFlyout'
import '../styles/home.css'

const navigation = [
  ['首页', House], ['我的项目', Menu], ['一键成片', Film], ['Movie Agent', SquarePlay],
  ['工具箱', SlidersHorizontal], ['团队资产库', Library], ['素材广场', Orbit],
] as const
const features = [
  ['3D 导演台', '画布 · 分镜与调度', 'director', '?tool=scheduling_storyboard'],
  ['AI 艺术创作', '探索画面的艺术风格', 'art', '?scene=image'],
  ['720 全景', '从一张图环视整个场景', 'panorama', '?tool=panorama'],
  ['剧本创作', '从一个想法写出故事', 'script', '?scene=text'],
  ['音色修改', '调整视频中的声音', 'voice', '?scene=edit'],
  ['电影创作', '把故事变成影像', 'movie', '?scene=t2v'],
]
const works = [
  ['星空之下', photos.nightSky.src], ['雪山来信', photos.snowMountain.src],
  ['雾起山间', photos.mistMountain.src], ['湖畔', photos.lakeTree.src],
]

export default function HomePage() {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const toolbox = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [script, setScript] = useState('')
  const [ratio, setRatio] = useState('16:9')
  const [style, setStyle] = useState('不限设定')
  const [latest, setLatest] = useState(false)
  const upload = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState('')
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => { if (!toolbox.current?.contains(e.target as Node)) setOpen(false) }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  const create = () => nav('/canvas?scene=t2v', { state: {
    prompt: [script.trim(), style === '不限设定' ? '' : style].filter(Boolean).join('\n'), ratio,
  } })

  return <div className="home">
    <aside className="home-side">
      <img className="home-brand" src={media('home/brand.webp')} alt="PhanthyMovie" />
      <nav aria-label="主导航">
        {navigation.map(([name, Icon]) => name === '工具箱' ? <div key={name} ref={toolbox}>
          <button ref={trigger} className={'home-nav' + (open ? ' active' : '')}
            aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
            <Icon /> <span>{name}</span>
          </button>
          {open && <ToolboxFlyout onPick={key => nav('/canvas?tool=' + key)} onBlank={() => nav('/canvas?scene=empty')} />}
        </div> : <div key={name} className={'home-nav' + (name === '首页' ? ' active' : '')}><Icon /><span>{name}</span></div>)}
      </nav>
      <div className="home-nav home-contact"><Headphones /><span>联系我们</span></div>
    </aside>
    <main className="home-main">
      <img className="home-aqua" src={media('home/aqua.webp')} alt="" />
      <div className="home-account"><span aria-label="帮助"><CircleHelp size={15} /></span><span>登录 / 注册</span></div>
      <div className="home-content">
        <header className="home-hero">
          <h1>开启你的 <strong>创作</strong>旅程</h1>
          <div className="home-tabs"><span><Workflow />工作流</span><button onClick={() => nav('/canvas')}><Palette />画布</button></div>
        </header>
        <div className="home-input">
          <textarea aria-label="剧本" value={script} onChange={e => setScript(e.target.value)} placeholder="上传或粘贴剧本，开始您的创作旅程" />
          <div className="home-controls">
            <select aria-label="画幅比例" value={ratio} onChange={e => setRatio(e.target.value)}>{['16:9','9:16','1:1'].map(v => <option key={v}>{v}</option>)}</select>
            <select aria-label="画面风格" value={style} onChange={e => setStyle(e.target.value)}>{['不限设定','写实','动漫','3D'].map(v => <option key={v}>{v}</option>)}</select>
            <input hidden type="file" accept=".txt,.md,text/plain" ref={upload} onChange={async e => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) try { setScript(await file.text()); setFileError('') } catch { setFileError('读取失败，请重新选择文件') }
            }} />
            <button className="home-add" aria-label="上传剧本" onClick={() => upload.current?.click()}><Plus size={15} /></button>
            <button className="home-create" onClick={create}>创建项目</button>
          </div>
        </div>
        {fileError && <p role="alert">{fileError}</p>}
        <ol className="home-steps">{['剧本分析','项目资产库','关键帧生成','视频制作'].map((s,i) => <li key={s}>{i+1}.{s}</li>)}</ol>
        <section className="home-features" aria-label="创作推荐">
          <button className="home-feature home-offer" onClick={() => nav('/canvas?scene=t2v')}>
            <img src={media('home/temple.webp')} alt="" /><b>视频生成限时福利</b><small>Phai – M1 限时免费</small><span>立即参加</span>
          </button>
          {features.map(([title,desc,pic,route]) => <button key={pic} className="home-feature" onClick={() => nav('/canvas'+route)}>
            <img src={media('home/'+pic+'.webp')} alt="" /><b>{title}</b><small>{desc}</small>
          </button>)}
        </section>
        <section className="home-works">
          <header><h2>优秀作品</h2><div>{['最新','热门'].map((label,i) => <button key={label} aria-pressed={latest === (i === 0)} onClick={() => setLatest(i === 0)}>{label}</button>)}</div></header>
          <div className="home-gallery">{(latest ? [...works].reverse() : works).map(([name,src]) => <figure key={name}><img src={src} alt={name}/><figcaption>{name}</figcaption></figure>)}</div>
        </section>
      </div>
    </main>
  </div>
}
