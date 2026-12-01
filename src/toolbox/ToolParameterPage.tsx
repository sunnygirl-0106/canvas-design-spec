import { useState } from 'react'
import { ArrowLeft, Lock } from 'lucide-react'
import { useCanvas } from '../store/canvas'
import { imageModelById, imageModels, BALANCE } from '../data/models'
import { demoAssets } from '../data/demoAssets'
import type { Tool } from '../data/tools'
import { changeModel, paramsPrice, toolDefaults, type ToolParams } from '../logic/params'
import Select from '../ui/Select'
import PreviewVideo from './PreviewVideo'
import { runTool } from './runTool'

/** 一排可点的选项（比例 / 清晰度 / 张数） */
function Picker({ options, value, onChange, label }: { options: string[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="picker" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} role="radio" aria-checked={o === value} className={o === value ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  )
}
const Readonly = ({ value, reason }: { value: string; reason: string }) => (
  <span className="readonly"><Lock size={12} />{value}<small>{reason}</small></span>
)
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="field"><span className="field-l">{label}</span><div className="field-v">{children}</div></div>
)

/**
 * 参数页 —— 字段规则照工具箱 demo 的 ToolParameterPage / OneToolFields：
 * one 类：模型 / 比例（按工具：跟随横竖、跟随原图、固定）/ 清晰度；
 * node 类：模型 / 比例 / 清晰度 / 张数（设定图固定 16:9 + 最高清晰度，不给张数）。
 */
export default function ToolParameterPage({ tool, nodeId, onBack }: { tool: Tool; nodeId: string; onBack: () => void }) {
  const source = useCanvas((s) => s.nodes.find((n) => n.id === nodeId))
  const dims = { w: source?.data.w ?? 16, h: source?.data.h ?? 9 }
  const [p, setP] = useState<ToolParams>(() => toolDefaults(tool, dims))
  const model = imageModelById(p.model)
  const design = tool.feature === 'design'
  const set = (patch: Partial<ToolParams>) => setP({ ...p, ...patch })

  const ratio = tool.type === 'one'
    ? tool.ratioMode === 'orientation'
      ? <Picker label="比例" options={['16:9', '9:16']} value={p.ratio} onChange={(ratio) => set({ ratio })} />
      : <Readonly value={p.ratio} reason={tool.ratioMode === 'fixed' ? '三视图版式固定' : '跟随原图'} />
    : design ? <Readonly value={p.ratio} reason="设定图固定 16:9" />
      : tool.ratioMode === 'follow' ? <Readonly value={p.ratio} reason="跟随原图" />
        : <Picker label="比例" options={model.ratios} value={p.ratio} onChange={(ratio) => set({ ratio })} />

  return (
    <div className="tpp" aria-label="工具参数页">
      <header>
        <button className="tpp-back" aria-label="返回工具列表" onClick={onBack}><ArrowLeft size={16} /></button>
        <h3>{tool.group} / <b>{tool.name}</b></h3>
        {tool.beta && <i className="itool-beta">beta</i>}
      </header>
      <div className="tpp-body">
        <p className="tpp-desc">{tool.description}</p>
        <PreviewVideo asset={demoAssets[tool.key]} />
        <div className="fields">
          <Field label="模型">
            <Select value={p.model} options={imageModels.map((m) => ({ value: m.id, label: m.name, tag: m.recommended ? '推荐' : undefined }))}
              onChange={(id) => setP(changeModel(p, imageModelById(id), dims, tool))} />
          </Field>
          <Field label="比例">{ratio}</Field>
          <Field label="清晰度">
            {design ? <Readonly value={p.size} reason="设定图固定使用最高清晰度" />
              : <Picker label="清晰度" options={model.sizes} value={p.size} onChange={(size) => set({ size })} />}
          </Field>
          {tool.type === 'node' && !design && (
            <Field label="张数"><Picker label="张数" options={['1', '2', '4']} value={String(p.count)} onChange={(v) => set({ count: Number(v) })} /></Field>
          )}
        </div>
        {tool.type === 'node' && <p className="tpp-note">点生成会先在右侧建一个空节点，在下方提示词面板里补充描述后再出图。</p>}
      </div>
      <footer>
        <span className="tpp-cost"><b>✦ {paramsPrice(p)}</b> · 余额 {BALANCE}</span>
        <button className="gp-send" onClick={() => runTool(tool, nodeId, p)}>生成</button>
      </footer>
    </div>
  )
}
