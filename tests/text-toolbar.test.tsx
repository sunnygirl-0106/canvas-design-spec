import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import RichTextEditor from '../src/nodes/RichTextEditor'
import { useCanvas } from '../src/store/canvas'

function Editor({ id }: { id: string }) {
  const node = useCanvas(state => state.nodes.find(item => item.id === id))!
  return <RichTextEditor id={id} data={node.data} toolbar expanded />
}

describe('文本工具条', () => {
  beforeEach(() => {
    useCanvas.getState().setAll([], [])
    const id = useCanvas.getState().addNode('text', { x: 0, y: 0 }, { text: '测试文本' })
    render(<Editor id={id} />)
  })

  it('复用媒体节点的玻璃胶囊，颜色排在正文和加粗之前', () => {
    const toolbar = screen.getByRole('toolbar', { name: '文本格式' })
    expect(toolbar).toHaveClass('vtool')
    expect(toolbar.parentElement).toHaveClass('vtool-ring')
    expect(within(toolbar).getAllByRole('button').map(button => button.getAttribute('aria-label')))
      .toEqual(['颜色', '段落样式', '加粗', '斜体', '下划线'])
    expect(within(toolbar).getByRole('button', { name: '段落样式' })).toHaveTextContent('正文')
  })

  it('复用分组色板，更新节点颜色和工具条色点，支持清除', () => {
    fireEvent.click(screen.getByRole('button', { name: '颜色' }))
    const palette = screen.getByRole('dialog', { name: '颜色' })
    fireEvent.click(within(palette).getByRole('button', { name: '青' }))
    expect(useCanvas.getState().nodes[0].data.color).toBe('#5fd4c4')
    expect(screen.getByRole('button', { name: '颜色' }).querySelector('.grp-dot')).toHaveStyle({ background: '#5fd4c4' })
    expect(within(palette).getByRole('button', { name: '青' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(within(palette).getByRole('button', { name: '无色' }))
    expect(useCanvas.getState().nodes[0].data.color).toBeNull()
  })

  it('颜色与段落菜单互斥，支持 Escape 和点击外部关闭', () => {
    fireEvent.click(screen.getByRole('button', { name: '颜色' }))
    fireEvent.click(screen.getByRole('button', { name: '段落样式' }))
    expect(screen.queryByRole('dialog', { name: '颜色' })).not.toBeInTheDocument()
    expect(within(screen.getByRole('menu', { name: '段落样式' })).getAllByRole('menuitemradio')).toHaveLength(6)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '颜色' }))
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('dialog', { name: '颜色' })).not.toBeInTheDocument()
  })

  it('点击工具条保留编辑选区', () => {
    const listener = vi.fn((event: MouseEvent) => expect(event.defaultPrevented).toBe(true))
    document.addEventListener('mousedown', listener, { once: true })
    fireEvent.mouseDown(screen.getByRole('button', { name: '加粗' }))
    expect(listener).toHaveBeenCalledOnce()
  })
})
