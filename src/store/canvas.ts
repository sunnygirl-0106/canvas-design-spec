/**
 * 画布主 store：节点 / 连线 / 打组 / 撤销重做 / 复制粘贴 / 假生成。
 * 结构参照 demo-canvas 的 store/canvas.ts —— React Flow 受控，组件用 selector 读、事件里 getState() 调动作。
 */
import { create } from 'zustand'
import {
  addEdge, applyEdgeChanges, applyNodeChanges,
  type Connection, type Edge, type EdgeChange, type Node, type NodeChange,
} from '@xyflow/react'
import { customAlphabet } from 'nanoid'
import type { ToolKey } from '../data/tools'

export type NodeKind = 'text' | 'image' | 'video' | 'group'
/** 组内排列方式：按连线整理（上游在左）/ 横排 / 竖排 / 宫格 */
export type ArrangeMode = 'flow' | 'row' | 'column' | 'grid'
export type NodeStatus = 'ready' | 'empty' | 'generating'

export interface NodeData extends Record<string, unknown> {
  name: string
  status: NodeStatus
  /** 图片 / 视频地址 */
  src?: string
  poster?: string
  dur?: number
  /** 素材原始宽高，用来算节点比例 */
  w?: number
  h?: number
  text?: string
  /** 文本节点 / 组的着色（null = 无色） */
  color?: string | null
  /** 由工具箱 node 类工具建出来、等待补充提示词的空节点 */
  tool?: ToolKey
  /** 画面右下角的小字：AI生成 / 示意 */
  label?: string
  /** 「示意」结果用的滤镜 */
  filter?: string
  /** 宫格切分提示（3 = 九宫格） */
  grid?: number
  panorama?: boolean
  /** 透明底（抠图结果）：画面下垫棋盘格 */
  alpha?: boolean
  /** 视频局部编辑的专注态节点（Figma 06） */
  focus?: 'edit'
  /** 连线上要说的那句话（挂在 target 节点上，edge 读） */
  via?: { source: string; op: string }
}

export type CNode = Node<NodeData, NodeKind>
interface Snap { nodes: CNode[]; edges: Edge[] }

export const newId = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ', 4)

export const KIND_NAME: Record<NodeKind, string> = { text: '文本节点', image: '图片节点', video: '视频节点', group: '分组' }

/** 节点宽度：有素材的按面积恒定换算（横图宽、竖图窄），空节点给固定宽 */
export function widthOf(kind: NodeKind, d: Partial<NodeData>): number {
  if (kind === 'text') return 340
  if (kind === 'group') return 600
  if (d.focus) return 520
  if (d.panorama) return 420
  if (d.w && d.h) return Math.round(Math.min(440, Math.max(150, Math.sqrt(57000 * (d.w / d.h)))))
  return 300
}

const cloneSnap = (nodes: CNode[], edges: Edge[]): Snap =>
  ({ nodes: nodes.map((n) => ({ ...n, data: { ...n.data }, style: { ...n.style } })), edges: edges.map((e) => ({ ...e })) })

/** 节点在画布上的绝对位置（组内节点的 position 是相对组的） */
export function absPos(n: CNode, nodes: CNode[]) {
  if (!n.parentId) return n.position
  const p = nodes.find((x) => x.id === n.parentId)
  return p ? { x: p.position.x + n.position.x, y: p.position.y + n.position.y } : n.position
}
export const sizeOf = (n: CNode) => ({
  w: n.measured?.width ?? (n.style?.width as number) ?? widthOf(n.type as NodeKind, n.data),
  h: n.measured?.height ?? (n.style?.height as number) ?? 200,
})

export function isValidConnection(c: Connection | Edge, nodes: CNode[], edges: Edge[]) {
  if (!c.source || !c.target || c.source === c.target) return false
  const t = nodes.find((n) => n.id === c.target)
  if (!t || t.type === 'group') return false
  return !edges.some((e) => e.source === c.source && e.target === c.target)
}

/** 某个节点的直接上游 */
export const upstreamOf = (id: string, nodes: CNode[], edges: Edge[]) =>
  edges.filter((e) => e.target === id).map((e) => nodes.find((n) => n.id === e.source)).filter(Boolean) as CNode[]

interface CanvasState {
  nodes: CNode[]
  edges: Edge[]
  past: Snap[]
  future: Snap[]
  clipboard: Snap | null
  /** 悬浮中的节点：连线高亮联动 */
  hover: string | null

  setAll: (nodes: CNode[], edges: Edge[]) => void
  onNodesChange: (c: NodeChange<CNode>[]) => void
  onEdgesChange: (c: EdgeChange[]) => void
  onConnect: (c: Connection) => void
  setHover: (id: string | null) => void

  snapshot: () => void
  undo: () => void
  redo: () => void

  addNode: (kind: NodeKind, pos: { x: number; y: number }, data?: Partial<NodeData>, opts?: { select?: boolean }) => string
  updateNode: (id: string, patch: Partial<NodeData>) => void
  connect: (source: string, target: string) => void
  disconnect: (edgeId: string) => void
  select: (ids: string[]) => void
  deleteSelection: () => void
  copySelection: () => void
  paste: (at?: { x: number; y: number }) => void
  /** 点节点右侧 ⊕：右边新建一个同类空节点并连上 */
  spawnDownstream: (id: string) => string | undefined
  /** 在某节点右侧放一个结果节点并连线 */
  spawnRight: (sourceId: string, kind: NodeKind, data: Partial<NodeData>, opts?: { gap?: number; dy?: number }) => string

  groupSelection: () => string | undefined
  ungroup: (id: string) => void
  /** 重排组内节点，并把组框收到刚好包住它们 */
  arrangeGroup: (id: string, mode: ArrangeMode) => void

  /** 假生成：节点先转 generating，2.5s 后填入结果 */
  fakeGenerate: (id: string, result: Partial<NodeData>, ms?: number) => void
  nextName: (kind: NodeKind) => string
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()

export const useCanvas = create<CanvasState>((set, get) => ({
  nodes: [],
  edges: [],
  past: [],
  future: [],
  clipboard: null,
  hover: null,

  setAll: (nodes, edges) => { timers.forEach(clearTimeout); timers.clear(); set({ nodes, edges, past: [], future: [], hover: null }) },
  onNodesChange: (c) => set({ nodes: applyNodeChanges(c, get().nodes) }),
  onEdgesChange: (c) => set({ edges: applyEdgeChanges(c, get().edges) }),
  onConnect: (c) => {
    if (!isValidConnection(c, get().nodes, get().edges)) return
    get().snapshot()
    set({ edges: addEdge({ ...c, id: `e-${c.source}-${c.target}` }, get().edges) })
  },
  setHover: (hover) => set({ hover }),

  snapshot: () => {
    const { nodes, edges, past } = get()
    set({ past: [...past.slice(-59), cloneSnap(nodes, edges)], future: [] })
  },
  undo: () => {
    const { past, future, nodes, edges } = get()
    const prev = past.at(-1)
    if (!prev) return
    set({ ...prev, past: past.slice(0, -1), future: [cloneSnap(nodes, edges), ...future] })
  },
  redo: () => {
    const { past, future, nodes, edges } = get()
    const next = future[0]
    if (!next) return
    set({ ...next, past: [...past, cloneSnap(nodes, edges)], future: future.slice(1) })
  },

  nextName: (kind) => {
    const prefix = KIND_NAME[kind]
    const used = get().nodes.map((n) => n.data.name)
    let i = 1
    while (used.includes(`${prefix}${i}`)) i++
    return `${prefix}${i}`
  },

  addNode: (kind, pos, data = {}, opts = { select: true }) => {
    get().snapshot()
    const id = newId()
    const status: NodeStatus = data.status ?? (data.src || data.text ? 'ready' : 'empty')
    const node: CNode = {
      id, type: kind, position: pos,
      style: { width: widthOf(kind, data) },
      data: { name: data.name ?? get().nextName(kind), ...data, status },
      selected: !!opts.select,
    }
    const others = opts.select ? get().nodes.map((n) => (n.selected ? { ...n, selected: false } : n)) : get().nodes
    set({ nodes: [...others, node] })
    return id
  },

  updateNode: (id, patch) =>
    set({ nodes: get().nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch }, ...(patch.w || 'focus' in patch || patch.panorama ? { style: { ...n.style, width: widthOf(n.type as NodeKind, { ...n.data, ...patch }) } } : {}) } : n)) }),

  connect: (source, target) => {
    if (!isValidConnection({ source, target, sourceHandle: null, targetHandle: null }, get().nodes, get().edges)) return
    set({ edges: [...get().edges, { id: `e-${source}-${target}`, source, target }] })
  },
  disconnect: (edgeId) => { get().snapshot(); set({ edges: get().edges.filter((e) => e.id !== edgeId) }) },

  select: (ids) => set({ nodes: get().nodes.map((n) => ({ ...n, selected: ids.includes(n.id) })) }),

  deleteSelection: () => {
    const { nodes, edges } = get()
    const sel = new Set(nodes.filter((n) => n.selected).map((n) => n.id))
    const selEdges = edges.filter((e) => e.selected)
    if (!sel.size && !selEdges.length) return
    get().snapshot()
    // 删组 = 连同组内节点一起删
    nodes.forEach((n) => { if (n.parentId && sel.has(n.parentId)) sel.add(n.id) })
    set({
      nodes: nodes.filter((n) => !sel.has(n.id)),
      edges: edges.filter((e) => !e.selected && !sel.has(e.source) && !sel.has(e.target)),
    })
  },

  copySelection: () => {
    const { nodes, edges } = get()
    const sel = nodes.filter((n) => n.selected && n.type !== 'group' && !n.parentId)
    if (!sel.length) return
    const ids = new Set(sel.map((n) => n.id))
    set({ clipboard: cloneSnap(sel, edges.filter((e) => ids.has(e.source) && ids.has(e.target))) })
  },
  paste: (at) => {
    const clip = get().clipboard
    if (!clip) return
    get().snapshot()
    const map = new Map<string, string>()
    const minX = Math.min(...clip.nodes.map((n) => n.position.x))
    const minY = Math.min(...clip.nodes.map((n) => n.position.y))
    const nodes = clip.nodes.map((n) => {
      const id = newId()
      map.set(n.id, id)
      const position = at ? { x: at.x + n.position.x - minX, y: at.y + n.position.y - minY } : { x: n.position.x + 40, y: n.position.y + 40 }
      return { ...n, id, position, selected: true, data: { ...n.data, name: `${n.data.name} 副本` } }
    })
    const edges = clip.edges.map((e) => ({ ...e, id: `e-${map.get(e.source)}-${map.get(e.target)}`, source: map.get(e.source)!, target: map.get(e.target)! }))
    set({ nodes: [...get().nodes.map((n) => ({ ...n, selected: false })), ...nodes], edges: [...get().edges, ...edges] })
  },

  spawnRight: (sourceId, kind, data, opts = {}) => {
    const { nodes } = get()
    const src = nodes.find((n) => n.id === sourceId)
    if (!src) return ''
    const p = absPos(src, nodes)
    const { w } = sizeOf(src)
    const gap = opts.gap ?? 120
    // 右侧同一列已经有东西就往下错开
    const x = p.x + w + gap
    let y = p.y + (opts.dy ?? 0)
    const taken = (yy: number) => nodes.some((n) => {
      const q = absPos(n, nodes); const s = sizeOf(n)
      return n.type !== 'group' && q.x < x + 300 && q.x + s.w > x && q.y < yy + 200 && q.y + s.h > yy
    })
    for (let i = 0; i < 8 && taken(y); i++) y += 240
    const id = get().addNode(kind, { x, y }, data)
    set({ edges: [...get().edges, { id: `e-${sourceId}-${id}`, source: sourceId, target: id }] })
    return id
  },

  spawnDownstream: (id) => {
    const src = get().nodes.find((n) => n.id === id)
    if (!src || src.type === 'group') return
    return get().spawnRight(id, src.type as NodeKind, {})
  },

  groupSelection: () => {
    const { nodes } = get()
    const sel = nodes.filter((n) => n.selected && n.type !== 'group' && !n.parentId)
    if (sel.length < 1) return
    get().snapshot()
    const pad = 36
    const boxes = sel.map((n) => ({ p: n.position, s: sizeOf(n) }))
    // 节点标题在节点体上方 ~26px，框顶多留一截
    const x0 = Math.min(...boxes.map((b) => b.p.x)) - pad
    const y0 = Math.min(...boxes.map((b) => b.p.y)) - pad - 24
    const x1 = Math.max(...boxes.map((b) => b.p.x + b.s.w)) + pad
    const y1 = Math.max(...boxes.map((b) => b.p.y + b.s.h)) + pad
    const gid = newId()
    const used = nodes.filter((n) => n.type === 'group').length
    const group: CNode = {
      id: gid, type: 'group', position: { x: x0, y: y0 },
      style: { width: x1 - x0, height: y1 - y0 },
      data: { name: `分组${used + 1}`, status: 'ready', color: null },
      selected: true,
    }
    const ids = new Set(sel.map((n) => n.id))
    const rest = nodes.filter((n) => !ids.has(n.id)).map((n) => ({ ...n, selected: false }))
    const kids = sel.map((n) => ({ ...n, parentId: gid, selected: false, position: { x: n.position.x - x0, y: n.position.y - y0 } }))
    // 组必须排在子节点前面（React Flow 的要求）
    set({ nodes: [...rest, group, ...kids] })
    return gid
  },

  ungroup: (id) => {
    const { nodes } = get()
    const g = nodes.find((n) => n.id === id && n.type === 'group')
    if (!g) return
    get().snapshot()
    set({
      nodes: nodes.filter((n) => n.id !== id).map((n) => n.parentId === id
        ? { ...n, parentId: undefined, selected: true, position: { x: n.position.x + g.position.x, y: n.position.y + g.position.y } }
        : { ...n, selected: false }),
    })
  },

  arrangeGroup: (id, mode) => {
    const { nodes, edges } = get()
    const g = nodes.find((n) => n.id === id && n.type === 'group')
    const kids = nodes.filter((n) => n.parentId === id)
    if (!g || !kids.length) return
    get().snapshot()
    const depth = groupDepths(kids, edges)
    // 上游在前；同一层按现在的位置（先上后下、先左后右）
    const order = [...kids].sort((a, b) => depth.get(a.id)! - depth.get(b.id)! || a.position.y - b.position.y || a.position.x - b.position.x)
    const size = new Map(kids.map((n) => [n.id, sizeOf(n)]))
    // 和打组时一致：四周 36，顶上多留节点标题的 24；节点间横向给连线 / ⊕ 留 100，纵向给标题留 64
    const PAD = 36, TOP = 60, GX = 100, GY = 64
    const pos = new Map<string, { x: number; y: number }>()
    // 先按「列」分好，每列从上往下摆，列与列垂直居中
    let cols: CNode[][]
    if (mode === 'row') cols = order.map((n) => [n])
    else if (mode === 'column') cols = [order]
    else if (mode === 'grid') {
      const k = Math.ceil(Math.sqrt(order.length))
      cols = Array.from({ length: k }, (_, c) => order.filter((_, i) => i % k === c)).filter((c) => c.length)
    } else {
      const max = Math.max(...depth.values())
      cols = Array.from({ length: max + 1 }, (_, d) => order.filter((n) => depth.get(n.id) === d))
    }
    if (mode === 'grid') {
      // 宫格要行列都对齐：行高取该行最高
      const k = cols.length
      const rowH = Array.from({ length: Math.ceil(order.length / k) }, (_, r) => Math.max(...order.slice(r * k, r * k + k).map((n) => size.get(n.id)!.h)))
      let x = PAD
      cols.forEach((col) => {
        let y = TOP
        col.forEach((n, r) => { pos.set(n.id, { x, y }); y += rowH[r] + GY })
        x += Math.max(...col.map((n) => size.get(n.id)!.w)) + GX
      })
    } else {
      const colH = cols.map((col) => col.reduce((h, n) => h + size.get(n.id)!.h, 0) + GY * (col.length - 1))
      const H = Math.max(...colH)
      let x = PAD
      cols.forEach((col, i) => {
        let y = TOP + (mode === 'row' ? 0 : (H - colH[i]) / 2)
        col.forEach((n) => { pos.set(n.id, { x, y }); y += size.get(n.id)!.h + GY })
        x += Math.max(...col.map((n) => size.get(n.id)!.w)) + GX
      })
    }
    const right = Math.max(...kids.map((n) => pos.get(n.id)!.x + size.get(n.id)!.w)) + PAD
    const bottom = Math.max(...kids.map((n) => pos.get(n.id)!.y + size.get(n.id)!.h)) + PAD
    set({
      nodes: nodes.map((n) => n.id === id
        ? { ...n, style: { ...n.style, width: Math.max(240, Math.round(right)), height: Math.max(160, Math.round(bottom)) } }
        : pos.has(n.id) ? { ...n, position: pos.get(n.id)! } : n),
    })
  },

  fakeGenerate: (id, result, ms = 2500) => {
    clearTimeout(timers.get(id))
    get().updateNode(id, { status: 'generating' })
    timers.set(id, setTimeout(() => {
      timers.delete(id)
      if (!get().nodes.some((n) => n.id === id)) return
      get().updateNode(id, { ...result, status: 'ready', tool: undefined })
    }, ms))
  },
}))

/** 组内每个节点的层级：只看组内连线，没有组内上游的是 0，否则 = 最长上游链长度 */
export function groupDepths(kids: CNode[], edges: Edge[]) {
  const ids = new Set(kids.map((n) => n.id))
  const inner = edges.filter((e) => ids.has(e.source) && ids.has(e.target))
  const depth = new Map<string, number>()
  const visit = (id: string, seen: Set<string>): number => {
    if (depth.has(id)) return depth.get(id)!
    if (seen.has(id)) return 0 // 有环就当作断开
    seen.add(id)
    const d = Math.max(-1, ...inner.filter((e) => e.target === id).map((e) => visit(e.source, seen))) + 1
    depth.set(id, d)
    return d
  }
  kids.forEach((n) => visit(n.id, new Set()))
  return depth
}

/** 当前唯一选中的节点（多选时返回 undefined） */
export const soleSelected = (nodes: CNode[]) => {
  const sel = nodes.filter((n) => n.selected)
  return sel.length === 1 ? sel[0] : undefined
}
