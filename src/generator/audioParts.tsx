/** 音频面板的小件：停顿 / 语气词插入、音色键、参数键 */
import { useRef, useState } from 'react'
import { ArrowLeftRight, AudioLines, SlidersHorizontal } from 'lucide-react'
import { INTERJECTIONS, PAUSES, voiceById } from '../data/models'
import { useDismiss } from '../canvas/hooks'

/** 一个会往上弹浮层的按钮：点外面收起 */
function usePop() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(ref, () => setOpen(false), open)
  return { open, setOpen, ref }
}

/** 提示词上方的「<#> 停顿」：常用秒数 + 自定义（0.01–99.99s），插进去的是 <#秒数#> */
export function PauseInsert({ onInsert }: { onInsert: (s: string) => void }) {
  const { open, setOpen, ref } = usePop()
  const [custom, setCustom] = useState('')
  const sec = Number(custom)
  const valid = custom.trim() !== '' && sec >= 0.01 && sec <= 99.99
  const pick = (s: string) => { onInsert(`<#${s}#>`); setOpen(false); setCustom('') }
  return (
    <div className="au-ins-wrap" ref={ref}>
      <button className={'au-ins' + (open ? ' on' : '')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <code>{'<#>'}</code>停顿
      </button>
      {open && (
        <div className="overlay gp-drop up au-drop" role="menu" aria-label="插入停顿">
          {PAUSES.map((p) => <button key={p} role="menuitem" onClick={() => pick(p)}><span>{p}s</span></button>)}
          <form className="au-custom" onSubmit={(e) => { e.preventDefault(); if (valid) pick(String(sec)) }}>
            <input value={custom} inputMode="decimal" placeholder="自定义" aria-label="自定义停顿秒数"
              onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ''))} onKeyDown={(e) => e.stopPropagation()} />
            <button type="submit" disabled={!valid}>确定</button>
          </form>
        </div>
      )}
    </div>
  )
}

/** 「() 语气词」：只列中文，插进去的也是中文，如（轻笑） */
export function InterjectionInsert({ onInsert }: { onInsert: (s: string) => void }) {
  const { open, setOpen, ref } = usePop()
  return (
    <div className="au-ins-wrap" ref={ref}>
      <button className={'au-ins' + (open ? ' on' : '')} aria-expanded={open} onClick={() => setOpen(!open)}>
        <code>()</code>语气词
      </button>
      {open && (
        <div className="overlay gp-drop up au-drop au-scroll" role="menu" aria-label="插入语气词">
          <h5>选择语气词</h5>
          {INTERJECTIONS.map((name) => (
            <button key={name} role="menuitem" onClick={() => { onInsert(`(${name})`); setOpen(false) }}>
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 底栏的按钮只带一个悬停提示，不展开二级浮层（和原平台一致） */
const Tip = ({ label }: { label: string }) => <span className="au-tip" role="presentation">{label}</span>

/** 底栏的音色：波形图标 + 音色名 + ⇄ */
export function VoiceField({ value }: { value: string }) {
  return (
    <div className="gp-field-wrap">
      <button className="gp-field au-voice" aria-label={`音色：${voiceById(value).name}`}>
        <span className="gp-field-ic"><AudioLines size={15} /></span>{voiceById(value).name}<ArrowLeftRight size={13} className="gp-caret" />
        <Tip label="切换音色" />
      </button>
    </div>
  )
}

/** 底栏的参数键 */
export function AudioParamsButton() {
  return (
    <div className="gp-field-wrap">
      <button className="gp-field ic" aria-label="参数设置">
        <SlidersHorizontal size={15} />
        <Tip label="参数设置" />
      </button>
    </div>
  )
}
