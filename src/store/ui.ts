/** 画布上的界面状态：工具箱开到哪、提示条、快捷键面板、大屏编辑 */
import { create } from 'zustand'
import type { ToolKey } from '../data/tools'

export interface Toast { id: number; text: string; action?: { label: string; run: () => void } }

interface UiState {
  /** 节点工具栏上的工具箱：开在哪个节点、停在哪个工具的参数页 */
  toolbox: { nodeId: string; tool?: ToolKey } | null
  toast: Toast | null
  shortcuts: boolean
  /** 文本节点大屏编辑 */
  bigText: string | null
  /** 节点工具栏上那些只是示意的按钮被点时，提示一句 */
  openToolbox: (nodeId: string, tool?: ToolKey) => void
  closeToolbox: () => void
  showToast: (text: string, action?: Toast['action'], ms?: number) => void
  hideToast: () => void
  setShortcuts: (v: boolean) => void
  setBigText: (id: string | null) => void
}

let toastTimer: ReturnType<typeof setTimeout> | undefined

export const useUi = create<UiState>((set) => ({
  toolbox: null,
  toast: null,
  shortcuts: false,
  bigText: null,
  openToolbox: (nodeId, tool) => set({ toolbox: { nodeId, tool } }),
  closeToolbox: () => set({ toolbox: null }),
  showToast: (text, action, ms = 5000) => {
    clearTimeout(toastTimer)
    const id = Date.now()
    set({ toast: { id, text, action } })
    toastTimer = setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), ms)
  },
  hideToast: () => { clearTimeout(toastTimer); set({ toast: null }) },
  setShortcuts: (shortcuts) => set({ shortcuts }),
  setBigText: (bigText) => set({ bigText }),
}))

export const notBuilt = (name: string) =>
  useUi.getState().showToast(`「${name}」在本仓库里只做了样式示意`, undefined, 2200)
