import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Background, BackgroundVariant, ReactFlow, SelectionMode, useNodesInitialized, useReactFlow, useStore,
  type Connection, type Edge, type EdgeTypes, type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { isValidConnection, useCanvas, type CNode, type NodeKind } from '../store/canvas'
import { useUi } from '../store/ui'
import { isTyping, ZoomVar } from './hooks'
import TextNode from '../nodes/TextNode'
import ImageNode from '../nodes/ImageNode'
import VideoNode from '../nodes/VideoNode'
import AudioNode, { AUDIO_ACCEPT, loadAudioFile } from '../nodes/AudioNode'
import GroupNode from '../nodes/GroupNode'
import DashedEdge from './edges/DashedEdge'
import TopBar from './TopBar'
import LeftDock, { type Tool as DockTool } from './LeftDock'
import ZoomBar, { CanvasMap } from './ZoomBar'
import { NodeMenu, PaneMenu, type MenuPos } from './ContextMenu'
import AddNodeMenu from './AddNodeMenu'
import { BigTextEditor, Shortcuts, ToastBar } from './Overlays'
import type { EntryKey } from '../data/tools'
import { reducedMotion, SpotChip, SpotFrame, useSpotTimeline, type SpotPhase } from './Spotlight'

const nodeTypes: NodeTypes = { text: TextNode, image: ImageNode, video: VideoNode, audio: AudioNode, group: GroupNode }
const edgeTypes: EdgeTypes = { dashed: DashedEdge }
const defaultEdgeOptions = { type: 'dashed' }

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export default function Canvas({ focusGroup }: { focusGroup?: string }) {
  const st = useCanvas()
  const { screenToFlowPosition, fitView, setViewport, setCenter } = useReactFlow()
  const width = useStore((s) => s.width)
  const initialized = useNodesInitialized()
  const fitted = useRef(false)
  const [pane, setPane] = useState<MenuPos | null>(null)
  const [nodeMenu, setNodeMenu] = useState<(MenuPos & { id: string }) | null>(null)
  const [addMenu, setAddMenu] = useState<MenuPos | null>(null)
  const [tool, setTool] = useState<DockTool>('hand')
  const [snap, setSnap] = useState(false)
  const [map, setMap] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const dropAt = useRef({ x: 0, y: 0 })
  const [spot, setSpot] = useState<{ id: string; phase: SpotPhase } | null>(null)
  const endSpot = useCallback(() => setSpot(null), [])
  const fadeSpot = useCallback(() => setSpot((s) => (s && s.phase !== 'out' ? { ...s, phase: 'out' } : s)), [])
  useSpotTimeline(spot?.phase ?? null, endSpot, fadeSpot)
  const flyTimer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(flyTimer.current), [])

  // 首次有节点时对焦：选中节点居中偏上，给下方的生成面板留位置
  useEffect(() => {
    if (fitted.current || !initialized || !width) return
    if (focusGroup && !st.nodes.some((n) => n.type === 'group' && n.id.startsWith('example-'))) return
    fitted.current = true
    const group = focusGroup && st.nodes.find((n) => n.id === focusGroup)
    if (group) {
      // 从首页工具箱跳进来：先铺开全部示例，再把镜头推到这一组，落定后流光
      const target = { nodes: [group], padding: 0.16, maxZoom: 0.9 }
      if (reducedMotion()) {
        void fitView(target)
        setSpot({ id: group.id, phase: 'lock' })
        return
      }
      // 起点：以目标组为中心拉远到最小缩放，四周是其它示例，像从一面墙里挑出这一块
      const gw = group.measured?.width ?? 0, gh = group.measured?.height ?? 0
      void setCenter(group.position.x + gw / 2, group.position.y + gh / 2, { zoom: 0.2 })
      setSpot({ id: group.id, phase: 'fly' })
      // 不放进 effect 的清理里：节点量好尺寸也会让这个 effect 重跑
      flyTimer.current = setTimeout(() => {
        void fitView({ ...target, duration: 1100, ease: easeInOutCubic })
          .then(() => setSpot((s) => (s?.phase === 'fly' ? { ...s, phase: 'lock' } : s)))
      }, 260)
      return
    }
    const sel = st.nodes.find((n) => n.selected && n.type !== 'group')
    if (st.nodes.length <= 1 && sel) {
      const w = (sel.measured?.width ?? 300)
      void setViewport({ x: width / 2 - sel.position.x - w / 2, y: 180 - sel.position.y, zoom: 1 })
    } else if (st.nodes.length) {
      // 有选中节点时下方要给生成面板留位置；没选中（比如功能示例）就上下均匀留白
      const bottom = st.nodes.some((n) => n.selected) ? '360px' : '120px'
      void fitView({ padding: { top: '90px', bottom, left: '100px', right: '60px' }, maxZoom: 0.9 })
    }
  }, [focusGroup, initialized, st.nodes, width, fitView, setViewport, setCenter])

  const posAt = useCallback((x: number, y: number): MenuPos => {
    const f = screenToFlowPosition({ x, y })
    return { x, y, flowX: f.x, flowY: f.y }
  }, [screenToFlowPosition])

  const closeMenus = () => { setPane(null); setNodeMenu(null); setAddMenu(null) }

  /* 快捷键 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return
      const c = useCanvas.getState()
      const meta = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (meta && k === 'z') { e.preventDefault(); e.shiftKey ? c.redo() : c.undo() }
      else if (meta && k === 'c') c.copySelection()
      else if (meta && k === 'v') { e.preventDefault(); c.paste() }
      else if (meta && k === 'g') {
        e.preventDefault()
        const g = c.nodes.find((n) => n.selected && n.type === 'group')
        if (e.shiftKey) { if (g) c.ungroup(g.id) } else c.groupSelection()
      }
      else if (e.key === 'Delete' || e.key === 'Backspace') c.deleteSelection()
      else if (e.key === 'Escape') { c.select([]); useUi.getState().closeToolbox() }
      else if (!meta && k === 'v') setTool('select')
      else if (!meta && k === 'h') setTool('hand')
      else if (e.key === '?') useUi.getState().setShortcuts(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const addAt = (kind: NodeKind, p: MenuPos) =>
    useCanvas.getState().addNode(kind, { x: p.flowX - 150, y: p.flowY - 100 })
  const openUpload = (p: MenuPos) => { dropAt.current = { x: p.flowX - 150, y: p.flowY - 100 }; file.current?.click() }

  const addMedia = (f: File, at: { x: number; y: number }) => {
    if (f.type.startsWith('audio/')) {
      loadAudioFile(useCanvas.getState().addNode('audio', at, { name: f.name.replace(/\.\w+$/, '') }), f)
      return
    }
    const src = URL.createObjectURL(f)
    if (f.type.startsWith('video/')) {
      const v = document.createElement('video')
      v.preload = 'metadata'
      v.onloadedmetadata = () => useCanvas.getState().addNode('video', at, { src, w: v.videoWidth, h: v.videoHeight, dur: +v.duration.toFixed(1), name: f.name.replace(/\.\w+$/, '') })
      v.src = src
    } else {
      const im = new Image()
      im.onload = () => useCanvas.getState().addNode('image', at, { src, w: im.naturalWidth, h: im.naturalHeight, name: f.name.replace(/\.\w+$/, '') })
      im.src = src
    }
  }

  // 飞入 / 流光期间压暗其它组：只换 className，不动 store 里的节点
  const dim = spot && spot.phase !== 'out' ? spot.id : null
  const nodes = dim ? st.nodes.map((n) => ({ ...n, className: n.id === dim || n.parentId === dim ? 'spot-in' : 'spot-dim' })) : st.nodes
  const edges = dim ? st.edges.map((e) => (e.source.startsWith(dim + '-') ? e : { ...e, className: 'spot-dim' })) : st.edges
  const spotGroup = spot && st.nodes.find((n) => n.id === spot.id)

  return (
    <>
      <ReactFlow<CNode, Edge>
        nodes={nodes}
        edges={edges}
        onNodesChange={st.onNodesChange}
        onEdgesChange={st.onEdgesChange}
        onConnect={st.onConnect as (c: Connection) => void}
        onNodeDragStart={() => st.snapshot()}
        isValidConnection={(c) => isValidConnection(c, st.nodes, st.edges)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        deleteKeyCode={null}
        multiSelectionKeyCode="Shift"
        selectionOnDrag={tool === 'select'}
        panOnDrag={tool === 'select' ? [1, 2] : true}
        selectionMode={SelectionMode.Partial}
        panOnScroll
        zoomOnScroll={false}
        zoomOnPinch
        minZoom={0.2}
        maxZoom={2}
        snapToGrid={snap}
        snapGrid={[22, 22]}
        defaultViewport={{ x: 120, y: 120, zoom: 0.9 }}
        connectOnClick={false}
        connectionLineStyle={{ stroke: 'var(--teal)', strokeWidth: 1.5, strokeDasharray: '4 4' }}
        proOptions={{ hideAttribution: true }}
        onPaneClick={() => { closeMenus(); fadeSpot(); useUi.getState().closeToolbox() }}
        onMoveStart={(e) => { if (e) fadeSpot() }}
        onNodeClick={() => fadeSpot()}
        onPaneContextMenu={(e) => { e.preventDefault(); closeMenus(); setPane(posAt(e.clientX, e.clientY)) }}
        onNodeContextMenu={(e, n) => {
          e.preventDefault(); closeMenus()
          if (!n.selected) useCanvas.getState().select([n.id])
          setNodeMenu({ ...posAt(e.clientX, e.clientY), id: n.id })
        }}
        onSelectionContextMenu={(e) => { e.preventDefault(); closeMenus(); setNodeMenu({ ...posAt(e.clientX, e.clientY), id: '' }) }}
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } }}
        onDrop={(e) => {
          e.preventDefault()
          const at = screenToFlowPosition({ x: e.clientX, y: e.clientY })
          Array.from(e.dataTransfer.files).filter((f) => /^(image|video|audio)\//.test(f.type))
            .forEach((f, i) => addMedia(f, { x: at.x + i * 36, y: at.y + i * 36 }))
        }}
        className={tool === 'select' ? 'tool-select' : 'tool-hand'}
      >
        <ZoomVar />
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--dot)" />
        {spotGroup && <SpotFrame group={spotGroup} phase={spot.phase} />}
        {map && <CanvasMap />}
      </ReactFlow>
      {spotGroup && <SpotChip entry={spotGroup.id.replace(/^example-/, '') as EntryKey} phase={spot.phase} />}

      <TopBar />
      <LeftDock tool={tool} onTool={setTool} onAdd={(e) => { closeMenus(); setAddMenu(posAt(e.clientX + 14, e.clientY - 20)) }} />
      <ZoomBar snap={snap} onSnap={() => setSnap((s) => !s)} map={map} onMap={() => setMap((m) => !m)} />
      <ToastBar />
      <Shortcuts />
      <BigTextEditor />

      {pane && (
        <PaneMenu pos={pane} onClose={() => setPane(null)}
          onAddNode={() => { setAddMenu(pane); setPane(null) }}
          onUpload={() => openUpload(pane)} />
      )}
      {nodeMenu && <NodeMenu pos={nodeMenu} onClose={() => setNodeMenu(null)} />}
      {addMenu && (
        <AddNodeMenu pos={addMenu} onClose={() => setAddMenu(null)}
          onPick={(k) => { addAt(k, addMenu); setAddMenu(null) }}
          onUpload={() => { openUpload(addMenu); setAddMenu(null) }} />
      )}
      <input ref={file} type="file" accept={`image/*,video/*,${AUDIO_ACCEPT}`} hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) addMedia(f, dropAt.current) }} />
    </>
  )
}
