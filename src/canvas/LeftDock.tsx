import { Clock, Folder, Keyboard, LayoutGrid, MousePointer2, Plus, type LucideIcon } from 'lucide-react'
import { HandIcon } from './chromeIcons'
import type { MouseEvent, ReactNode } from 'react'
import { notBuilt, useUi } from '../store/ui'

export type Tool = 'hand' | 'select'

const MODES: { tool: Tool; label: string; icon: LucideIcon | typeof HandIcon }[] = [
  { tool: 'select', label: '框选', icon: MousePointer2 },
  { tool: 'hand', label: '抓手', icon: HandIcon },
]

/** 悬停在按钮右侧浮出的名字 */
function Tip({ label }: { label: string }) {
  return <span className="dock-tip" role="presentation">{label}</span>
}

function DockBtn({ icon: Icon, label, onClick, children }: {
  icon: LucideIcon; label: string; onClick: () => void; children?: ReactNode
}) {
  return (
    <button className="dock-b" aria-label={label} onClick={onClick}>
      <Icon size={20} strokeWidth={1.7} />
      <Tip label={label} />
      {children}
    </button>
  )
}

/**
 * 框选 / 抓手：平时只露当前那一个，和别的按钮一样不亮，
 * 悬停时右侧弹出一颗小胶囊，两个图标并排、当前那个垫着亮块，点哪个换哪个；直接点主按钮也能来回切。
 */
function ModeSwitch({ tool, onTool }: { tool: Tool; onTool: (t: Tool) => void }) {
  const cur = MODES.find((m) => m.tool === tool)!
  return (
    <div className="dock-mode">
      <button className="dock-b" aria-label={`${cur.label} · 点击或悬停切换`} aria-haspopup="true"
        onClick={() => onTool(tool === 'select' ? 'hand' : 'select')}>
        <cur.icon size={20} />
      </button>
      <div className="dock-fly" data-tool={tool} role="radiogroup" aria-label="画布操作方式">
        {MODES.map((m) => (
          <button key={m.tool} role="radio" aria-checked={m.tool === tool} aria-label={m.label}
            className={m.tool === tool ? 'on' : ''} onClick={() => onTool(m.tool)}>
            <m.icon size={19} />
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * 左侧工具条 —— 一整条全圆角竖轨，和左下缩放条同一块面：
 * 暖白圆钮「添加节点」（同「生成」键）｜ 框选 / 抓手（悬停展开二选一）｜ 素材 / 模板 / 历史 ｜ 快捷键。
 * 每枚按钮悬停在右侧浮出名字，不靠浏览器原生 title。
 */
export default function LeftDock({ tool, onTool, onAdd }: { tool: Tool; onTool: (t: Tool) => void; onAdd: (e: MouseEvent) => void }) {
  const setShortcuts = useUi((s) => s.setShortcuts)
  return (
    <nav className="dock" aria-label="画布工具">
      <button className="dock-add" aria-label="添加节点" onClick={onAdd}>
        <Plus size={20} strokeWidth={2.3} />
        <Tip label="添加节点" />
      </button>
      <i className="dock-sep" />
      <ModeSwitch tool={tool} onTool={onTool} />
      <i className="dock-sep" />
      <DockBtn icon={Folder} label="素材" onClick={() => notBuilt('素材')} />
      <DockBtn icon={LayoutGrid} label="模板" onClick={() => notBuilt('模板')} />
      <DockBtn icon={Clock} label="历史记录" onClick={() => notBuilt('历史记录')} />
      <i className="dock-sep" />
      <DockBtn icon={Keyboard} label="快捷键" onClick={() => setShortcuts(true)} />
    </nav>
  )
}
