import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import { useReactFlow, useStore, useUpdateNodeInternals } from '@xyflow/react'

/**
 * 节点标签 / ⊕ 跟随画布缩放的松紧（沿用 demo-canvas）：缩小时跟着画面一起缩，
 * 放大过 100% 后按 1/√z 跟随 —— 画面翻倍，标签只长 1.41 倍。
 */
export const zkOf = (zoom: number) => Math.max(1, zoom) ** -0.5
export const useZk = () => useStore((s) => zkOf(s.transform[2]))

/** 把 --z / --zk 写到 :root，不渲染任何东西，避免缩放时整棵节点树重画 */
export function ZoomVar() {
  const zoom = useStore((s) => s.transform[2])
  const { getNodes } = useReactFlow()
  const update = useUpdateNodeInternals()
  useEffect(() => {
    const css = document.documentElement.style
    css.setProperty('--z', String(zoom))
    css.setProperty('--zk', String(zkOf(zoom)))
    const t = setTimeout(() => update(getNodes().map((n) => n.id)), 90)
    return () => clearTimeout(t)
  }, [zoom, getNodes, update])
  return null
}

/** 菜单贴着鼠标弹出，但不跑出可视区 */
export function useMenuPos(ref: RefObject<HTMLElement | null>, x: number, y: number) {
  const [p, setP] = useState({ left: x, top: y })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setP({ left: Math.max(8, Math.min(x, window.innerWidth - r.width - 8)), top: Math.max(8, Math.min(y, window.innerHeight - r.height - 8)) })
  }, [ref, x, y])
  return p
}

/** 点外面 / 按 Esc 关闭 */
export function useDismiss(ref: RefObject<HTMLElement | null>, onClose: (reason: 'outside' | 'escape') => void, active = true) {
  useEffect(() => {
    if (!active) return
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose('outside') }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose('escape') } }
    document.addEventListener('mousedown', down, true)
    window.addEventListener('keydown', key, true)
    return () => { document.removeEventListener('mousedown', down, true); window.removeEventListener('keydown', key, true) }
  }, [ref, onClose, active])
}

export const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}
