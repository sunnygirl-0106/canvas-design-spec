/**
 * 首页 —— 只做示意（灰白线框），重点是侧栏「工具箱」悬停出来的那块浮层：
 * 内容取自工具箱 demo 里真正实现的工具，点哪个就带着 ?tool=<key> 跳进画布。
 */
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ToolboxFlyout from './ToolboxFlyout'
import '../styles/home.css'

const NAV = ['首页', '我的项目', '一键成片', '模型对话广场', '工具箱', '团队资产库', '素材广场']
const PROJECTS = [
  { name: '工具教程', meta: ['修改于 11-30 00:35'] },
  { name: '古风仙剑奇侠传', meta: ['写实', '16:9 横屏', '修改于 11-16 14:20'] },
  { name: '未命名项目 3', meta: ['修改于 11-16 11:05'] },
  { name: '下课课间', meta: ['3d', '9:16 竖屏', '修改于 11-15 21:40'], tag: '一键成片' },
]

export default function HomePage() {
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const show = () => { clearTimeout(timer.current); setOpen(true) }
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(false), 160) }

  return (
    <div className="home">
      <div className="home-banner">视频生成限时福利 · 限时免费 <a>立即体验 ›</a></div>
      <header className="home-top">
        <span className="home-logo"><i />PhanthyMovie</span>
        <span className="home-top-r"><a>充值中心</a><span>✦ 219,529</span><i className="home-circle" /><i className="home-avatar" /></span>
      </header>
      <div className="home-main">
        <aside className="home-side">
          {NAV.map((n, i) => n === '工具箱' ? (
            <div key={n} className={'home-nav toolbox' + (open ? ' on' : '')} onMouseEnter={show} onMouseLeave={hide}>
              <i />{n}<span className="chev">›</span>
              {open && <ToolboxFlyout onEnter={show} onLeave={hide}
                onPick={(key) => nav(`/canvas?tool=${key}`)} onBlank={() => nav('/canvas?scene=empty')} />}
            </div>
          ) : (
            <div key={n} className={'home-nav' + (i === 0 ? ' active' : '') + (i === 1 ? ' sep' : '')}><i />{n}</div>
          ))}
        </aside>
        <main className="home-content">
          <section className="home-hero">
            <h1>开启您的创作旅程</h1>
            <div className="home-tabs"><span className="on">工作流</span><span onClick={() => nav('/canvas')}>画布</span></div>
            <div className="home-input">
              <span>描述你的故事…</span>
              <button onClick={() => nav('/canvas')}>创建项目 ↑</button>
            </div>
            <p className="home-steps">1 剧本 › 2 项目资产库 › 3 关键帧生成 › 4 视频制作</p>
          </section>
          <section className="home-banners">
            {['一键成片', '3D导演台', '720全景'].map((t) => (
              <div key={t} className="home-card-ph"><small>上新</small><b>{t}</b><span>画布 · 图像工具</span></div>
            ))}
          </section>
          <h3 className="home-h3">最近项目 <a onClick={() => nav('/canvas')}>查看全部 ›</a></h3>
          <section className="home-projects">
            {PROJECTS.map((p) => (
              <div key={p.name} className="home-project" onClick={() => nav('/canvas')}>
                <div className="thumb">{p.tag && <small>{p.tag}</small>}</div>
                <b>{p.name}</b>
                {p.meta.map((m) => <span key={m}>{m}</span>)}
              </div>
            ))}
          </section>
        </main>
      </div>
    </div>
  )
}
