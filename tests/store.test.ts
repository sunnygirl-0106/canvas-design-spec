import { BASIC_ACTIONS, PANORAMA, tools } from '../src/data/tools'
import { beforeEach, describe, expect, it } from 'vitest'
import { sizeOf, useCanvas } from '../src/store/canvas'
import { downloadableIn, runnableIn } from '../src/nodes/groupActions'
import { inferMode } from '../src/store/generator'
import { exampleGroupId, loadScene, loadToolboxCanvas } from '../src/data/scenes'

const c = () => useCanvas.getState()

describe('canvas store', () => {
  beforeEach(() => c().setAll([], []))

  it('建节点自动命名并选中新节点', () => {
    const a = c().addNode('image', { x: 0, y: 0 })
    const b = c().addNode('image', { x: 400, y: 0 })
    expect(c().nodes.map((n) => n.data.name)).toEqual(['图片节点1', '图片节点2'])
    expect(c().nodes.find((n) => n.id === a)!.selected).toBe(false)
    expect(c().nodes.find((n) => n.id === b)!.selected).toBe(true)
  })

  it('音频节点：自动命名、固定 360 宽，⊕ 原地点一下在右侧再建一个音频节点', () => {
    const a = c().addNode('audio', { x: 0, y: 0 })
    expect(c().nodes[0].data.name).toBe('音频节点1')
    expect(sizeOf(c().nodes[0]).w).toBe(360)
    const b = c().spawnDownstream(a)!
    expect(c().nodes.find((n) => n.id === b)!.type).toBe('audio')
    expect(c().edges).toEqual([expect.objectContaining({ source: a, target: b })])
  })

  it('连线校验：不许自连、不许重复', () => {
    const a = c().addNode('image', { x: 0, y: 0 })
    const b = c().addNode('video', { x: 400, y: 0 })
    c().connect(a, b); c().connect(a, b); c().connect(a, a)
    expect(c().edges).toHaveLength(1)
  })

  it('撤销 / 重做', () => {
    c().addNode('text', { x: 0, y: 0 })
    c().addNode('text', { x: 0, y: 400 })
    c().undo()
    expect(c().nodes).toHaveLength(1)
    c().redo()
    expect(c().nodes).toHaveLength(2)
  })

  it('打组：组排在子节点前面，子节点坐标转成相对坐标；解组还原', () => {
    const a = c().addNode('image', { x: 100, y: 100 })
    const b = c().addNode('image', { x: 500, y: 100 })
    c().select([a, b])
    const g = c().groupSelection()!
    const idx = (id: string) => c().nodes.findIndex((n) => n.id === id)
    expect(idx(g)).toBeLessThan(idx(a))
    const group = c().nodes[idx(g)]
    const kid = c().nodes[idx(a)]
    expect(kid.parentId).toBe(g)
    expect(kid.position.x + group.position.x).toBe(100)
    c().ungroup(g)
    expect(c().nodes.find((n) => n.id === a)!.position).toEqual({ x: 100, y: 100 })
    expect(c().nodes.some((n) => n.type === 'group')).toBe(false)
  })

  it('组内排列：横向排列顶部对齐，组框收到刚好包住', () => {
    const a = c().addNode('image', { x: 600, y: 300 })
    const b = c().addNode('image', { x: 0, y: 0 })
    const t = c().addNode('video', { x: 300, y: 500 })
    c().connect(a, t); c().connect(b, t)
    c().select([a, b, t])
    const g = c().groupSelection()!
    c().arrangeGroup(g, 'row')
    const at = (id: string) => c().nodes.find((n) => n.id === id)!
    expect(new Set([a, b, t].map(id => at(id).position.y))).toEqual(new Set([60]))
    expect(at(b).position.x).toBe(36)
    expect(at(t).position.x).toBeGreaterThan(at(a).position.x + sizeOf(at(a)).w)
    const right = Math.max(...[a, b, t].map((id) => at(id).position.x + sizeOf(at(id)).w))
    expect(at(g).style!.width).toBe(right + 36)
    c().arrangeGroup(g, 'column')
    expect(new Set([a, b, t].map((id) => at(id).position.x))).toEqual(new Set([36]))
    c().undo()
    expect(at(t).position.x).toBeGreaterThan(36)
  })

  it('整组执行只跑有上游或空着的节点', () => {
    const a = c().addNode('image', { x: 0, y: 0 }, { src: 'a.jpg', w: 4, h: 3 })
    const t = c().addNode('video', { x: 400, y: 0 })
    const done = c().addNode('image', { x: 0, y: 400 }, { src: 'b.jpg', w: 4, h: 3 })
    c().connect(a, t)
    c().select([a, t, done])
    const g = c().groupSelection()!
    expect(runnableIn(g, c().nodes).map((n) => n.id)).toEqual([t])
    expect(downloadableIn(g, c().nodes).map((n) => n.id).sort()).toEqual([a, done].sort())
  })

  it('删组连同组内节点一起删', () => {
    const a = c().addNode('image', { x: 0, y: 0 })
    c().select([a])
    const g = c().groupSelection()!
    c().select([g])
    c().deleteSelection()
    expect(c().nodes).toHaveLength(0)
  })
})

describe('视频模式推断（对照 Figma 各画框）', () => {
  const mode = () => inferMode('VIDA', c().nodes, c().edges)
  it.each([
    ['main', 'edit'], ['firstlast', 'firstlast'], ['omni', 'omni'], ['extend', 'extend'], ['t2v', 't2v'], ['edit', 'edit'],
  ])('%s → %s', (scene, expected) => {
    loadScene(scene)
    expect(mode()).toBe(expected)
  })
})

describe('功能示例', () => {
  it.each([...BASIC_ACTIONS, ...tools, PANORAMA].map((entry) => entry.key))('%s：一个分组里放 使用说明 + 原图 → 结果', (key) => {
    loadToolboxCanvas()
    const { nodes, edges } = useCanvas.getState()
    expect(nodes.filter((n) => n.type === 'group')).toHaveLength(25)
    const g = nodes.find((n) => n.id === exampleGroupId(key))!
    expect(g.data.name).toMatch(/示例$/)
    expect(nodes.filter((n) => n.parentId === g.id).map((n) => n.data.name)).toEqual(
      expect.arrayContaining(['使用说明', '图片节点1']))
    expect(edges).toContainEqual(expect.objectContaining({ source: `${g.id}-source`, target: `${g.id}-result` }))
    expect(nodes.find((n) => n.id === `${g.id}-result`)!.data.status).toBe('ready')
    expect(nodes.some((n) => n.selected)).toBe(false)
  })
})
