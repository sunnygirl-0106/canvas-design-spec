import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ToolboxFlyout from '../src/home/ToolboxFlyout'
import { tools } from '../src/data/tools'
import { demoAssets, demoSources, matchingResult } from '../src/data/demoAssets'
import { toolDefaults } from '../src/logic/params'

describe('工具清单', () => {
  it('收录工具箱 demo 的 16 个工具，每个都有示例视频', () => {
    expect(tools).toHaveLength(16)
    tools.forEach((t) => expect(demoAssets[t.key].video).toMatch(/\.mp4$/))
  })

  it('首页浮层列出 反推 / 抠图 + 16 个工具 + 720全景，点击回调带上工具 key', () => {
    const onPick = vi.fn()
    render(<ToolboxFlyout onPick={onPick} onBlank={() => {}} onEnter={() => {}} onLeave={() => {}} />)
    expect(screen.getAllByRole('menuitem')).toHaveLength(19)
    fireEvent.click(screen.getByText('抠图'))
    expect(onPick).toHaveBeenCalledWith('cutout')
    fireEvent.click(screen.getByText('多机位九宫格'))
    expect(onPick).toHaveBeenCalledWith('multi_cam_grid')
    fireEvent.click(screen.getByText('720全景'))
    expect(onPick).toHaveBeenCalledWith('panorama')
  })

  it('源图对得上才有真实结果', () => {
    expect(matchingResult('three_view', demoSources.b.src)).toBeTruthy()
    expect(matchingResult('three_view', demoSources.a.src)).toBeUndefined()
    expect(matchingResult('portrait_texture', demoSources.c.src)).toBeTruthy()
  })

  it('参数默认值照 demo 规则', () => {
    const t = (k: string) => tools.find((x) => x.key === k)!
    expect(toolDefaults(t('multi_cam_grid'), { w: 900, h: 1600 }).ratio).toBe('9:16')
    expect(toolDefaults(t('three_view'), { w: 1600, h: 900 }).ratio).toBe('4:3')
    expect(toolDefaults(t('portrait_texture'), { w: 1600, h: 900 })).toMatchObject({ model: 'gpt-image-2', size: '4K' })
    expect(toolDefaults(t('character'), { w: 1600, h: 900 })).toMatchObject({ model: 'gpt-image-2', size: '4K', ratio: '16:9' })
  })
})
