/**
 * 打组工具条的专属图标 —— 和组名前的 GroupGlyph 同一套语言：
 * 16 网格、1.4 描边、圆头圆角，圆角卡片 = 节点，四角取景框 = 组。
 * 渲染 15px 时笔画和 lucide（24 网格 2 描边）的粗细基本一致，能和图片工具栏混排。
 */
import type { ReactNode, SVGProps } from 'react'

function Svg({ size = 15, children, ...rest }: { size?: number; children: ReactNode } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>{children}</svg>
  )
}

/** 背景色：当前色的实心圆点 + 一圈细环；无色时是空心灰点 */
export function SwatchDot({ color }: { color: string | null | undefined }) {
  return (
    <span className="grp-dot" style={color ? { background: color, boxShadow: `0 0 0 3px ${color}29` } : undefined} aria-hidden />
  )
}

/** 排列：一张竖卡 + 两张方卡，自动排版 */
export function ArrangeIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="1.7" y="1.7" width="5.2" height="12.6" rx="1.6" />
      <rect x="9.1" y="1.7" width="5.2" height="5.2" rx="1.6" />
      <rect x="9.1" y="9.1" width="5.2" height="5.2" rx="1.6" />
    </Svg>
  )
}

/** 排列 · 按连线整理：两张上游卡汇到一张下游卡 */
export function FlowIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="1.5" y="1.8" width="4.4" height="4.4" rx="1.3" />
      <rect x="1.5" y="9.8" width="4.4" height="4.4" rx="1.3" />
      <rect x="10.1" y="5.8" width="4.4" height="4.4" rx="1.3" />
      <path d="M5.9 4C8 4 8 8 10.1 8M5.9 12C8 12 8 8 10.1 8" />
    </Svg>
  )
}

/** 排列 · 横向：三张竖卡一字排开 */
export function RowIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="1.5" y="3" width="3.4" height="10" rx="1.2" />
      <rect x="6.3" y="3" width="3.4" height="10" rx="1.2" />
      <rect x="11.1" y="3" width="3.4" height="10" rx="1.2" />
    </Svg>
  )
}

/** 排列 · 纵向：三张横卡上下叠 */
export function ColumnIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="3" y="1.5" width="10" height="3.4" rx="1.2" />
      <rect x="3" y="6.3" width="10" height="3.4" rx="1.2" />
      <rect x="3" y="11.1" width="10" height="3.4" rx="1.2" />
    </Svg>
  )
}

/** 排列 · 宫格 */
export function GridIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <rect x="1.7" y="1.7" width="5.2" height="5.2" rx="1.5" />
      <rect x="9.1" y="1.7" width="5.2" height="5.2" rx="1.5" />
      <rect x="1.7" y="9.1" width="5.2" height="5.2" rx="1.5" />
      <rect x="9.1" y="9.1" width="5.2" height="5.2" rx="1.5" />
    </Svg>
  )
}

/** 整组执行：组的四角取景框里放一个播放三角 —— 「把这一框跑起来」 */
export function RunGroupIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M1.5 5V3.2a1.7 1.7 0 0 1 1.7-1.7H5M11 1.5h1.8a1.7 1.7 0 0 1 1.7 1.7V5M14.5 11v1.8a1.7 1.7 0 0 1-1.7 1.7H11M5 14.5H3.2a1.7 1.7 0 0 1-1.7-1.7V11" />
      <path d="M6.4 5.4v5.2a.5.5 0 0 0 .76.43l4.2-2.6a.5.5 0 0 0 0-.86l-4.2-2.6a.5.5 0 0 0-.76.43Z" fill="currentColor" strokeWidth="1" />
    </Svg>
  )
}

/** 解组：取景框只剩对角两只角，原本叠在一起的两张卡沿对角线拉开（GroupGlyph 的反面） */
export function UngroupIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M1.5 5V3.2a1.7 1.7 0 0 1 1.7-1.7H5M14.5 11v1.8a1.7 1.7 0 0 1-1.7 1.7H11" />
      <rect x="4" y="4" width="3.6" height="3.6" rx="1" fill="currentColor" stroke="none" />
      <rect x="8.4" y="8.4" width="3.6" height="3.6" rx="1" />
    </Svg>
  )
}

/** 批量下载：两张叠放的卡，前一张里一支向下箭头 */
export function BatchDownloadIcon({ size }: { size?: number }) {
  return (
    <Svg size={size}>
      <path d="M5 1.5h7.5a2 2 0 0 1 2 2V11" />
      <rect x="1.5" y="4.5" width="10" height="10" rx="2" />
      <path d="M6.5 7v4.4M4.6 9.6l1.9 1.9 1.9-1.9" />
    </Svg>
  )
}
