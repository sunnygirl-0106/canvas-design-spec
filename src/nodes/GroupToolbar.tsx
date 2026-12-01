import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { useCanvas, type ArrangeMode } from '../store/canvas'
import { useDismiss } from '../canvas/hooks'
import ColorToolbar from './ColorToolbar'
import { downloadableIn, downloadGroup, runGroup, runnableIn } from './groupActions'
import {
  ArrangeIcon, BatchDownloadIcon, ColumnIcon, FlowIcon, GridIcon, RowIcon, RunGroupIcon, SwatchDot, UngroupIcon,
} from './groupIcons'

const ARRANGE: { mode: ArrangeMode; label: string; desc: string; icon: ReactNode }[] = [
  { mode: 'flow', label: '按连线整理', desc: '上游在左，下游往右', icon: <FlowIcon /> },
  { mode: 'row', label: '横向排列', desc: '一字排开，顶部对齐', icon: <RowIcon /> },
  { mode: 'column', label: '纵向排列', desc: '从上到下，左侧对齐', icon: <ColumnIcon /> },
  { mode: 'grid', label: '宫格排列', desc: '行列对齐，接近正方', icon: <GridIcon /> },
]

/** 排列时让节点 / 组框滑过去，而不是瞬移 */
function glide() {
  const flow = document.querySelector('.react-flow')
  flow?.classList.add('arranging')
  setTimeout(() => flow?.classList.remove('arranging'), 420)
}

/**
 * 打组上方工具条 —— 和图片工具栏同一颗玻璃药丸：
 * 背景色 ▾（展开 1b 色板）· 排列 ▾ ｜ 整组执行 · 解组 · 批量下载。
 */
export default function GroupToolbar({ id, color }: { id: string; color: string | null | undefined }) {
  const [menu, setMenu] = useState<'color' | 'arrange'>()
  const [at, setAt] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => setMenu(undefined), !!menu)
  const nodes = useCanvas((s) => s.nodes)
  const edges = useCanvas((s) => s.edges)
  const kids = nodes.filter((n) => n.parentId === id)
  const busy = kids.some((n) => n.data.status === 'generating')
  const runnable = runnableIn(id, nodes, edges).length
  const files = downloadableIn(id, nodes).length
  // 浮层左边对齐到点开它的那颗按钮
  const toggle = (m: 'color' | 'arrange', e: MouseEvent<HTMLButtonElement>) => {
    setAt(e.currentTarget.getBoundingClientRect().left - ref.current!.getBoundingClientRect().left)
    setMenu(menu === m ? undefined : m)
  }

  return (
    <div className="itb-anchor grp-anchor nodrag nowheel" ref={ref}>
      <div className="vtool-ring">
        <div className="vtool gtool" role="toolbar" aria-label="分组操作栏">
          <button aria-expanded={menu === 'color'} onClick={(e) => toggle('color', e)}>
            <SwatchDot color={color} />背景色<i className="itool-caret"><ChevronDown size={11} /></i>
          </button>
          <button aria-expanded={menu === 'arrange'} disabled={!kids.length} onClick={(e) => toggle('arrange', e)}>
            <ArrangeIcon />排列<i className="itool-caret"><ChevronDown size={11} /></i>
          </button>
          <i className="itool-sep" />
          <button className={busy ? 'busy' : ''} disabled={busy || !runnable} onClick={() => runGroup(id)}
            title={busy ? '组内节点生成中' : runnable ? `执行组内 ${runnable} 个节点` : '组内没有需要执行的节点'}>
            {busy ? <span className="spin" /> : <RunGroupIcon />}{busy ? '执行中' : '整组执行'}
          </button>
          <button title="解组（⇧⌘G）" onClick={() => useCanvas.getState().ungroup(id)}>
            <UngroupIcon />解组
          </button>
          <button disabled={!files} onClick={() => downloadGroup(id)} title={files ? `下载 ${files} 个文件` : '组内还没有可下载的素材'}>
            <BatchDownloadIcon />批量下载{files > 0 && <em className="gtool-n">{files}</em>}
          </button>
        </div>
      </div>

      {menu === 'color' && (
        <div className="overlay grp-pop grp-pop-color" style={{ left: at }} role="dialog" aria-label="背景色">
          <ColorToolbar id={id} value={color} />
        </div>
      )}
      {menu === 'arrange' && (
        <div className="overlay grp-pop grp-pop-arrange" style={{ left: at }} role="menu" aria-label="排列">
          {ARRANGE.map((a) => (
            <button key={a.mode} role="menuitem" onClick={() => { setMenu(undefined); glide(); useCanvas.getState().arrangeGroup(id, a.mode) }}>
              <span className="itool-tile">{a.icon}</span>
              <span className="grp-pop-txt"><b>{a.label}</b><small>{a.desc}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
