import { useEffect, useRef } from 'react'
import { demoAssets } from '../data/demoAssets'
import { BASIC_ACTIONS, PANORAMA, TOOL_GROUPS, tools, type EntryKey } from '../data/tools'

const categoryShapes = {
  图片编辑: 'M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm1 14h14l-4.6-6-3.3 4-2.3-2.5L5 17Zm3-8a1.6 1.6 0 1 0 0-3.2A1.6 1.6 0 0 0 8 9Z',
  分镜: 'M2 5.5 20.6 2l.8 4.3-4.4.8-2.4-3.2-2.2.4 2.4 3.2-4.5.9-2.4-3.3-2.2.4 2.4 3.3-5.4 1ZM2 11h20v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Zm8 2v6l5-3Z',
  设定图: 'm12 2 10 5.5L12 13 2 7.5Zm-8.1 9L12 15.5l8.1-4.5 1.9 1.1L12 18 2 12.1Zm0 5L12 20.5l8.1-4.5 1.9 1.1L12 23 2 17.1Z',
  画质光影: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3a7 7 0 1 1 0 14Z',
  画面推演: 'M4 4.5a1 1 0 0 1 1.5-.9l10.8 7.5a1 1 0 0 1 0 1.8L5.5 20.4a1 1 0 0 1-1.5-.9ZM18 5h3v14h-3Z',
  搭景与调度: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-6.9 6.6 2.6.3L9 11l3.4.4 1.9 2.5-1.5 2.4-.7 2.5-1.9-.8-.8-3-2.6-1.3-.2-2.6-1.9-1Zm9.2-3.2L17 6.7l1.8 2.6-2.6.8-1-1.5-2.1-.3-.7-1.6Z',
}

const cardCaptions: Record<EntryKey, string> = {
  reverse: '从画面提取提示词',
  cutout: '分离主体与背景',
  erase: '移除画面中的杂物',
  repaint: '重绘选定区域',
  relight: '调整画面光线与氛围',
  'wash-general': '优化画面细节与质感',
  'wash-clay': '将白模转为动漫画面',
  'wash-normal': '优化人物光影与质感',
  multi_cam_grid: '从九个机位看同一场景',
  storyboard_grid: '用九格画面推演剧情',
  storyboard_25: '生成二十五格连续分镜',
  storyboard: '把剧情画成分镜',
  scheduling_storyboard: '标出人物走位与机位',
  three_view: '呈现角色正侧背面',
  face_three_view: '呈现不同角度的面部',
  character: '设计角色造型与服饰',
  scene: '描绘场景布局与氛围',
  product: '展示产品结构与细节',
  portrait_texture: '还原自然皮肤质感',
  cinematic_lighting: '调整电影感光影',
  evolve_backward_10: '回看十秒前的画面',
  evolve_backward: '回看五秒前的画面',
  evolve_forward: '推演三秒后的画面',
  evolve_forward_15: '推演十五秒后的画面',
  panorama: '生成可环视的全景图',
}

const sections = [
  { title: '图片编辑', shape: categoryShapes.图片编辑, items: BASIC_ACTIONS.map(a => ({ ...a, asset: demoAssets[a.name], beta: false })) },
  ...TOOL_GROUPS.map(title => ({
    title, shape: categoryShapes[title], items: tools.filter(t => t.group === title).map(t => ({ ...t, asset: demoAssets[t.key] })),
  })),
  { title: '搭景与调度', shape: categoryShapes.搭景与调度, items: [{ ...PANORAMA, asset: demoAssets.panorama, beta: false }] },
]

export default function ToolboxFlyout({ onPick, onBlank }: {
  onPick: (key: EntryKey) => void
  onBlank: () => void
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = panel.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement
        if (entry.isIntersecting) void video.play().catch(() => {})
        else video.pause()
      }
    }, { root })
    root.querySelectorAll('video').forEach(video => observer.observe(video))
    return () => observer.disconnect()
  }, [])
  return <div ref={panel} className="flyout" role="menu" aria-label="工具箱">
    {sections.map(({ title, shape, items }) => <section key={title}>
      <h4><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d={shape} fill="currentColor" fillRule="evenodd" /></svg>{title} <small>{items.length}</small></h4>
      <div className="flyout-grid">{items.map(it => (
        <button key={it.key} className="flyout-card" role="menuitem" onClick={() => onPick(it.key)} title={it.description}>
          <span className="flyout-media">
            <video src={it.asset.video} poster={it.asset.poster} autoPlay muted playsInline loop preload="none" />
          </span>
          <span className="flyout-text"><b>{it.name}{it.beta && <em>beta</em>}</b><small>{cardCaptions[it.key]}</small></span>
        </button>
      ))}</div>
    </section>)}
    <footer>更多工具在画布的节点上<button onClick={onBlank}>创建空白画布</button></footer>
  </div>
}
