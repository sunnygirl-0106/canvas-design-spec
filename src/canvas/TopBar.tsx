import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BALANCE } from '../data/models'
import { avatars } from '../data/media'
import { notBuilt } from '../store/ui'
import { BackIcon, BellIcon, CartIcon, CloudCheckIcon, ContactIcon, GemIcon, HelpIcon, ManualIcon, ShareIcon } from './chromeIcons'
import { useDismiss } from './hooks'

/**
 * 顶栏 —— 左：返回 · 项目名 ｜ 画布名 · 分享 · 已同步；
 * 右：在线人数（叠放头像 + 在线点）·〔星钻余额 ｜ 充值〕·〔使用指南 ｜ 通知〕· 头像 —— 同类操作收进一颗胶囊。
 * 图标都是 chromeIcons 里自绘的，和左侧工具条同一套笔画。
 */
export default function TopBar() {
  const nav = useNavigate()
  return (
    <div className="topbar">
      <button className="tb-btn" aria-label="返回首页" onClick={() => nav('/')}><BackIcon /></button>
      <span className="tb-project">工具教程项目</span>
      <i className="tb-vsep" />
      <span className="tb-canvas">工具教程画布</span>
      <button className="tb-btn" aria-label="分享画布" onClick={() => notBuilt('分享')}><ShareIcon /></button>
      <span className="tb-sync"><CloudCheckIcon />已同步</span>

      <div className="tb-right">
        <span className="tb-online" aria-label="2 人在线：我、小林">
          <span className="tb-faces">
            {[avatars.me, avatars.mate].map((a) => (
              <span key={a.name} className="tb-face" title={a.name}><img src={a.src} alt="" /><i className="tb-live" /></span>
            ))}
          </span>
          2 人在线
        </span>
        <div className="tb-cap">
          <span className="tb-coin"><GemIcon size={18} />{BALANCE.toLocaleString('en-US')}</span>
          <i className="tb-cap-sep" />
          <button className="tb-ic" aria-label="充值" onClick={() => notBuilt('充值中心')}><CartIcon /><span className="tb-tip">充值</span></button>
        </div>
        <div className="tb-cap">
          <GuideMenu />
          <i className="tb-cap-sep" />
          <button className="tb-ic tb-bell" aria-label="通知（1 条未读）" onClick={() => notBuilt('通知')}><BellIcon size={18} /><b /><span className="tb-tip">通知</span></button>
        </div>
        <span className="tb-avatar"><img src={avatars.me.src} alt="我的头像" /></span>
      </div>
    </div>
  )
}

/** 使用指南：胶囊里一枚问号，点开向下弹出一块深色圆角面板（产品手册 / 联系我们） */
function GuideMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => setOpen(false), open)
  const pick = (name: string) => { setOpen(false); notBuilt(name) }
  return (
    <div className="tb-guide" ref={ref}>
      <button className="tb-ic" aria-label="使用指南" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <HelpIcon />{!open && <span className="tb-tip">使用指南</span>}
      </button>
      {open && (
        <div className="tb-guide-menu" role="menu" aria-label="使用指南">
          <button role="menuitem" onClick={() => pick('产品手册')}><ManualIcon size={20} />产品手册</button>
          <button role="menuitem" onClick={() => pick('联系我们')}><ContactIcon size={20} />联系我们</button>
        </div>
      )}
    </div>
  )
}
