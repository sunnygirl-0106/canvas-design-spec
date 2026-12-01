import { useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useDismiss } from '../canvas/hooks'

export interface Option { value: string; label: string; tag?: string; disabled?: boolean; icon?: React.ReactNode }

/** 深色下拉：按钮 + 浮层列表。up = 往上弹（贴在面板底栏时用） */
export default function Select({ value, options, onChange, up, className, render }: {
  value: string
  options: Option[]
  onChange: (v: string) => void
  up?: boolean
  className?: string
  /** 自定义按钮内容 */
  render?: (cur: Option | undefined, open: boolean) => React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => setOpen(false), open)
  const cur = options.find((o) => o.value === value)
  return (
    <div className={'sel-wrap' + (className ? ` ${className}` : '')} ref={ref}>
      <button type="button" className={'sel-btn' + (open ? ' on' : '')} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        {render ? render(cur, open) : <>{cur?.icon}<span>{cur?.label}</span>{cur?.tag && <i className="mdl-tier">{cur.tag}</i>}<ChevronDown size={12} /></>}
      </button>
      {open && (
        <div className={'overlay gp-drop' + (up ? ' up' : '')} role="listbox">
          {options.map((o) => (
            <button key={o.value} role="option" aria-selected={o.value === value} aria-disabled={o.disabled || undefined}
              className={o.value === value ? 'on' : ''} onClick={() => { if (o.disabled) return; onChange(o.value); setOpen(false) }}>
              <span>{o.icon}{o.label}{o.tag && <i className="mdl-tier">{o.tag}</i>}</span>
              {o.value === value && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
