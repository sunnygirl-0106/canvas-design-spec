/**
 * 画布外框（左侧工具条 / 缩放条）用的自绘图标 —— 24 网格、圆头描边，和 lucide 混排粗细一致。
 */
import type { ReactNode } from 'react'

function Svg({ size = 20, sw = 1.7, children }: { size?: number; sw?: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
  )
}

/**
 * 抓手：一笔外轮廓画出四指 + 拇指，指缝只留短短一截，不像 lucide 那样把指线拉进掌心。
 * 手形本身只占 24 格里约 16×17，比文件夹 / 时钟这类占满 20 的图标显小 ——
 * 整体绕中心放大 1.14，描边按同样比例收细，落到屏幕上的粗细和别的图标一样。
 */
const HAND_K = 1.14
export function HandIcon({ size = 20, sw = 1.7 }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw / HAND_K}>
      <g transform={`translate(12 12.6) scale(${HAND_K}) translate(-11.6 -12.6)`}>
        <path d="M6.8 13V8.2a1.6 1.6 0 0 1 3.2 0V5.6a1.6 1.6 0 0 1 3.2 0V6.6a1.6 1.6 0 0 1 3.2 0V9a1.6 1.6 0 0 1 3.2 0v5a7 7 0 0 1-7 7h-.6a6.4 6.4 0 0 1-4.9-2.3l-2.5-3a1.6 1.6 0 0 1 2.3-2.2l.9 1" />
        <path d="M10 8.2v2.6M13.2 6.6v3.6M16.4 9v1.8" />
      </g>
    </Svg>
  )
}

/** 地图：定位针立在一圈地面上（地面那圈在针尖后面断开） */
export function MapIcon({ size, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M12 17s5-4.6 5-8.8A5 5 0 0 0 7 8.2C7 12.4 12 17 12 17Z" />
      <circle cx="12" cy="8.4" r="1.8" />
      <path d="M8.2 15.2C5.6 15.7 4 16.6 4 17.6 4 19.2 7.6 20.5 12 20.5s8-1.3 8-2.9c0-1-1.6-1.9-4.2-2.4" />
    </Svg>
  )
}

/* ─── 顶栏 ─── */

export function BackIcon({ size = 18, sw = 1.8 }: { size?: number; sw?: number }) {
  return <Svg size={size} sw={sw}><path d="M14.5 6 8.5 12l6 6" /></Svg>
}

/** 分享：三个节点连在一起（和画布的连线是一回事） */
export function ShareIcon({ size = 17, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <circle cx="17.5" cy="6" r="2.5" /><circle cx="6.5" cy="12" r="2.5" /><circle cx="17.5" cy="18" r="2.5" />
      <path d="m8.7 10.8 6.6-3.6M8.7 13.2l6.6 3.6" />
    </Svg>
  )
}

/** 已同步：云里一个勾 */
export function CloudCheckIcon({ size = 16, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.6 4.5 4.5 0 0 0 7 18.5Z" />
      <path d="m9.5 13.6 2 2 3.6-3.8" />
    </Svg>
  )
}

/** 帮助：圆里一个问号 */
export function HelpIcon({ size = 18, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.7 9.6a2.4 2.4 0 0 1 4.6.9c0 1.6-2.3 2.1-2.3 3.4" />
      <circle cx="12" cy="16.6" r=".4" fill="currentColor" />
    </Svg>
  )
}

/** 充值：购物车 */
export function CartIcon({ size = 18, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M3 4.5h1.6c.5 0 .9.33 1 .8L7.8 15a1.8 1.8 0 0 0 1.75 1.4h7.1a1.8 1.8 0 0 0 1.75-1.38L20 8H6.3" />
      <circle cx="9.5" cy="20" r="1.2" /><circle cx="16.8" cy="20" r="1.2" />
    </Svg>
  )
}

/** 产品手册：一页折角文档 */
export function ManualIcon({ size = 18, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8Z" />
      <path d="M14 3.5V8h4.5" /><path d="M9 12.5h6M9 16h4" />
    </Svg>
  )
}

/** 联系我们：头戴耳麦 */
export function ContactIcon({ size = 18, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
      <rect x="3.5" y="13" width="4" height="6" rx="1.8" /><rect x="16.5" y="13" width="4" height="6" rx="1.8" />
      <path d="M18.5 19v.3a2.7 2.7 0 0 1-2.7 2.7H13" />
    </Svg>
  )
}

export function BellIcon({ size = 18, sw }: { size?: number; sw?: number }) {
  return (
    <Svg size={size} sw={sw}>
      <path d="M12 3.5a5.5 5.5 0 0 0-5.5 5.5v3.3c0 .9-.36 1.76-1 2.4l-.5.5a1 1 0 0 0 .7 1.8h12.6a1 1 0 0 0 .7-1.8l-.5-.5a3.4 3.4 0 0 1-1-2.4V9A5.5 5.5 0 0 0 12 3.5Z" />
      <path d="M10 20.2a2.3 2.3 0 0 0 4 0" />
    </Svg>
  )
}

/** 星钻：一大一小两颗四角星，蓝紫渐变实心（不描边） */
export function GemIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id="tb-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c3cfff" /><stop offset="1" stopColor="#7b93f0" />
        </linearGradient>
      </defs>
      <path d="M10 2c.6 5 2.6 7 7.6 7.6-5 .6-7 2.6-7.6 7.6-.6-5-2.6-7-7.6-7.6 5-.6 7-2.6 7.6-7.6Z" fill="url(#tb-gem)" />
      <path d="M18.5 14.6c.25 1.9 1.1 2.75 3 3-1.9.25-2.75 1.1-3 3-.25-1.9-1.1-2.75-3-3 1.9-.25 2.75-1.1 3-3Z" fill="#c3cfff" />
    </svg>
  )
}
