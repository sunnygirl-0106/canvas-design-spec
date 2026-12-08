/** 生成面板里的小件：素材行、模式胶囊、提示词框、底栏字段、模型浮层 */
import { useRef, useState, type RefObject } from 'react'
import {
  ArrowLeftRight, ArrowRightToLine, AudioLines, Box, Check, ChevronDown, Columns2, Copy, Pencil, Play, Type,
  type LucideIcon,
} from 'lucide-react'
import type { CNode } from '../store/canvas'
import { MODE_PLACEHOLDER, VIDEO_MODES, type VideoMode } from '../store/generator'
import { videoModels, type VideoModel } from '../data/models'
import { useDismiss } from '../canvas/hooks'

export const MODE_ICON: Record<VideoMode, LucideIcon> = { edit: Pencil, extend: ArrowRightToLine, firstlast: Columns2, omni: Copy, t2v: Type }

const thumbOf = (n: CNode) => (n.type === 'video' ? n.data.poster : n.data.src)

/** 面板左上的素材行：视频在前（带播放标），竖线隔开参考图；首尾帧是「首 ⇄ 尾」 */
export function MaterialRow({ mode, items, swapped, onSwap }: { mode: VideoMode | 'image'; items: CNode[]; swapped?: boolean; onSwap?: () => void }) {
  if (!items.length) return null
  if (mode === 'firstlast' && items.length === 2) {
    const [a, b] = swapped ? [items[1], items[0]] : items
    return (
      <div className="material-row">
        <Tile n={a} tag="首" />
        <button className="frame-swap" title="交换首尾帧" aria-label="交换首尾帧" onClick={onSwap}><ArrowLeftRight size={12} /></button>
        <Tile n={b} tag="尾" />
      </div>
    )
  }
  const vids = items.filter((n) => n.type === 'video')
  const rest = items.filter((n) => n.type !== 'video')
  return (
    <div className="material-row">
      {vids.map((n) => <Tile key={n.id} n={n} />)}
      {vids.length > 0 && rest.length > 0 && <i className="material-sep" />}
      {rest.map((n) => <Tile key={n.id} n={n} />)}
    </div>
  )
}

function Tile({ n, tag }: { n: CNode; tag?: string }) {
  const src = thumbOf(n)
  return (
    <span className="material-tile" title={n.data.name}>
      {src && n.type !== 'audio' ? <img src={src} alt={n.data.name} style={n.data.filter ? { filter: n.data.filter } : undefined} /> : n.type === 'audio' ? <AudioLines size={16} /> : <Type size={16} />}
      {n.type === 'video' && <i className="material-play"><Play size={9} fill="currentColor" /></i>}
      {tag && <b className="material-tag">{tag}</b>}
    </span>
  )
}

/** 模式胶囊：静止只露当前那一颗，悬停展开全部可选模式 */
export function ModeTabs({ mode, modes, onPick }: { mode: VideoMode; modes: VideoMode[]; onPick: (m: VideoMode) => void }) {
  const [open, setOpen] = useState(false)
  const list = open ? VIDEO_MODES.filter((m) => modes.includes(m.key)) : VIDEO_MODES.filter((m) => m.key === mode)
  return (
    <div className={'gp-tabs' + (open ? ' open' : '')} role="tablist" aria-label="生成模式"
      onMouseEnter={() => setOpen(modes.length > 1)} onMouseLeave={() => setOpen(false)}>
      {list.map((m) => {
        const Icon = MODE_ICON[m.key]
        return (
          <button key={m.key} role="tab" aria-selected={m.key === mode} className={'gp-orb' + (m.key === mode ? ' on' : '')}
            onClick={() => { onPick(m.key); setOpen(false) }}>
            <Icon size={18} /><span>{m.name}</span>
          </button>
        )
      })}
    </div>
  )
}

/** 提示词框：普通文本框；提示词里的 [xxx] 在未聚焦时渲染成灰底标签（局部编辑那句） */
export function PromptBox({ value, onChange, placeholder, big, prefix, inputRef }: {
  value: string; onChange: (v: string) => void; placeholder: string; big?: boolean; prefix?: React.ReactNode
  /** 需要往光标处插东西时（音频的停顿 / 语气词）拿 textarea */
  inputRef?: RefObject<HTMLTextAreaElement>
}) {
  const [editing, setEditing] = useState(false)
  const chips = /\[.+?\]/.test(value)
  return (
    <div className={'prompt-editor' + (big ? ' big' : '')}>
      {prefix}
      {chips && !editing ? (
        <div className="prompt-input rich" tabIndex={0} onClick={() => setEditing(true)} onFocus={() => setEditing(true)}>
          {value.split(/(\[.+?\])/).map((part, i) => /^\[.+\]$/.test(part)
            ? <span key={i} className="seg-chip">{part.slice(1, -1)}</span>
            : <span key={i}>{part}</span>)}
        </div>
      ) : (
        <textarea ref={inputRef} className="prompt-input" value={value} placeholder={placeholder} autoFocus={editing}
          aria-label="提示词" onChange={(e) => onChange(e.target.value)} onBlur={() => setEditing(false)}
          onKeyDown={(e) => e.stopPropagation()} />
      )}
    </div>
  )
}
export const modePlaceholder = (m: VideoMode) => MODE_PLACEHOLDER[m]

/** 底栏的一个设置字段：图标 + 值；有选项时点开往上弹 */
export function Field({ icon, label, options, value, onChange, disabled, title, follow, cam }: {
  icon: React.ReactNode; label: string; options?: string[]; value?: string; onChange?: (v: string) => void; disabled?: boolean; title?: string
  /** 跟随原片 / 首帧的只读值，字色降一级 */
  follow?: boolean
  /** 摄像机：无下拉的入口按钮，图标更小、左右内边距对称 */
  cam?: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => setOpen(false), open)
  return (
    <div className="gp-field-wrap" ref={ref}>
      <button className={'gp-field' + (open ? ' on' : '') + (follow ? ' follow' : '') + (cam ? ' cam' : '')} aria-disabled={disabled || !options || undefined} title={title}
        onClick={() => { if (!disabled && options) setOpen(!open) }}>
        <span className="gp-field-ic">{icon}</span>{label}
      </button>
      {open && options && (
        <div className="overlay gp-drop up" role="listbox">
          {options.map((o) => (
            <button key={o} role="option" aria-selected={o === value} className={o === value ? 'on' : ''} onClick={() => { onChange?.(o); setOpen(false) }}>
              <span>{o}</span>{o === value && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 比例小方框：跟着比例改宽高 */
export const RatioBox = ({ ratio, loose }: { ratio: string; loose?: boolean }) => {
  const [w, h] = ratio.includes(':') ? ratio.split(':').map(Number) : [16, 9]
  const s = 13 / Math.max(w, h)
  return <i className="ratio-box" data-loose={loose || undefined} style={{ width: Math.max(5, w * s), height: Math.max(5, h * s) }} />
}

/** 型号按钮：方块徽标 + 名字 + 推荐胶囊 */
export function ModelButton({ name, recommended, open, onClick, caret }: { name: string; recommended?: boolean; open?: boolean; onClick?: () => void; caret?: boolean }) {
  const inner = <>
    <span className="model-glyph"><Box size={14} /></span>
    <span className="gp-mdl-name" title={name}>{name}</span>
    {recommended && <i className="mdl-tier">推荐</i>}
    {caret && <ChevronDown size={13} className="gp-caret" />}
  </>
  // 放在 Select 里时外层已经是按钮，这里只给一层 span
  return onClick
    ? <button className={'gp-mdl' + (open ? ' on' : '')} aria-expanded={open} onClick={onClick}>{inner}</button>
    : <span className={'gp-mdl' + (open ? ' on' : '')}>{inner}</span>
}

/** 型号浮层（Figma 07）：当前项带参数说明和 ✓，当前模式不可用的置灰；默认是视频型号，音频传自己的清单 */
export function VideoModelPicker({ value, onPick, onClose, models = videoModels }: {
  value: string; onPick: (id: string) => void; onClose: () => void; models?: Pick<VideoModel, 'id' | 'name' | 'spec' | 'recommended' | 'disabled'>[]
}) {
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, onClose)
  return (
    <div className="overlay mdl-drop up" ref={ref} role="listbox" aria-label="选择模型">
      {models.map((m) => (
        <button key={m.id} role="option" aria-selected={m.id === value} aria-disabled={m.disabled || undefined}
          className={'mdl-row' + (m.id === value ? ' on' : '') + (m.disabled ? ' off' : '')}
          title={m.disabled ? '当前模式不支持该模型' : undefined}
          onClick={() => { if (!m.disabled) { onPick(m.id); onClose() } }}>
          <span className="model-glyph"><Box size={15} /></span>
          <span className="mdl-txt">
            <b>{m.name}{m.recommended && <i className="mdl-tier">推荐</i>}</b>
            {m.id === value && m.spec && <small>{m.spec}</small>}
          </span>
          {m.id === value && <span className="mdl-check"><Check size={12} /></span>}
        </button>
      ))}
    </div>
  )
}
