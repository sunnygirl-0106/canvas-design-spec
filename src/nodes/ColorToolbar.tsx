/**
 * 着色工具条 + 颜色换算 —— 照「文本节点打组-1b.html」：
 * 6 枚色块（第一枚是无色），当前色用双圈标出；组用横排，文本节点用竖排。
 */
import { useCanvas } from '../store/canvas'

export const PALETTE: (string | null)[] = [null, '#5fd4c4', '#93a8f2', '#e0b46a', '#e58fa8', '#b69cf0']
const NAMES = ['无色', '青', '蓝', '金', '粉', '紫']

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const rgba = (h: string, a: number) => `rgba(${rgb(h).join(',')},${a})`
/** base 和 h 之间按 t 线性混合 */
export function mix(h: string, base: string, t: number) {
  const a = rgb(h), b = rgb(base)
  return `rgb(${b.map((v, i) => Math.round(v + (a[i] - v) * t)).join(',')})`
}

export default function ColorToolbar({ id, value, vertical }: { id: string; value: string | null | undefined; vertical?: boolean }) {
  const set = (c: string | null) => {
    const s = useCanvas.getState()
    s.snapshot()
    s.updateNode(id, { color: c })
  }
  return (
    <div className={'color-bar nodrag' + (vertical ? ' v' : '')} role="toolbar" aria-label="着色">
      {PALETTE.map((c, i) => {
        const on = (value ?? null) === c
        return (
          <button key={i} className="swatch" title={NAMES[i]} aria-label={NAMES[i]} aria-pressed={on}
            style={{ background: c ?? '#3a3a40', boxShadow: on ? `0 0 0 2px #1e1e20, 0 0 0 3.5px ${c ?? '#a8a8ae'}` : undefined }}
            onClick={(e) => { e.stopPropagation(); set(c) }} />
        )
      })}
    </div>
  )
}
