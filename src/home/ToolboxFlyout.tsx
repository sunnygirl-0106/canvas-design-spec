import { ImageIcon } from 'lucide-react'
import { BASIC_ACTIONS, PANORAMA, TOOL_GROUPS, tools, type EntryKey } from '../data/tools'

/** 首页工具箱浮层：图片编辑（节点工具栏的基础动作）+ 工具箱 demo 的分组（分镜 / 设定图 / 画质光影 / 画面推演）+ 720全景 */
export default function ToolboxFlyout({ onPick, onBlank, onEnter, onLeave }: {
  onPick: (key: EntryKey) => void
  onBlank: () => void
  onEnter: () => void
  onLeave: () => void
}) {
  const sections = [
    { title: '图片编辑', items: BASIC_ACTIONS.map((a) => ({ key: a.key as EntryKey, name: a.name, desc: a.description, beta: false })) },
    ...TOOL_GROUPS.map((g) => ({ title: g, items: tools.filter((t) => t.group === g).map((t) => ({ key: t.key as EntryKey, name: t.name, desc: t.description, beta: t.beta })) })),
    { title: '搭景与调度', items: [{ key: PANORAMA.key as EntryKey, name: PANORAMA.name, desc: PANORAMA.description, beta: false }] },
  ]
  return (
    <div className="flyout" role="menu" aria-label="工具箱" onMouseEnter={onEnter} onMouseLeave={onLeave}
      onClick={(e) => e.stopPropagation()}>
      <div className="flyout-body">
        {sections.map((s) => (
          <section key={s.title}>
            <h4>{s.title}</h4>
            <div className="flyout-grid">
              {s.items.map((it) => (
                <button key={it.key} role="menuitem" className="flyout-card" onClick={() => onPick(it.key)}>
                  <span className="flyout-ph"><ImageIcon size={18} /></span>
                  <span className="flyout-txt">
                    <b>{it.name}{it.beta && <em>beta</em>}</b>
                    <small>{it.desc}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <footer>
        <span>更多工具在画布的节点上</span>
        <button onClick={onBlank}>创建空白画布</button>
      </footer>
    </div>
  )
}
