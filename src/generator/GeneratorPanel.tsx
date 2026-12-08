import { useEffect, useMemo, useRef, useState } from 'react'
import { useReactFlow } from '@xyflow/react'
import { Camera, Clock, Images, Maximize2, Minimize2, MonitorPlay, Sparkle, Volume2, VolumeX, X } from 'lucide-react'
import { upstreamOf, useCanvas, type CNode } from '../store/canvas'
import { availableModes, inferMode, useDraft, useGenerator, type Draft } from '../store/generator'
import { useUi } from '../store/ui'
import { audioModelById, audioModels, imageModelById, imageModels, textModelById, textModels, videoModelById } from '../data/models'
import { photos, videos } from '../data/media'
import { cameraHint, ordinaryPlaceholder, toolByKey } from '../data/tools'
import { price, validatePrompt } from '../logic/params'
import { toolResult } from '../toolbox/runTool'
import Select from '../ui/Select'
import { AudioParamsButton, InterjectionInsert, PauseInsert, VoiceField } from './audioParts'
import { Field, MaterialRow, ModeTabs, ModelButton, PromptBox, RatioBox, VideoModelPicker, modePlaceholder } from './parts'

type Kind = 'video' | 'image' | 'text' | 'audio'

/**
 * 生成面板：选中节点下方浮出（Figma 05：代码排版 720 宽、整体 zoom .88）。
 * 视频：素材行 + 模式胶囊（编辑 / 延长 / 首尾帧 / 全能参考 / 文生视频）+ 提示词 + 底栏；
 * 图片：照 Figma 08，工具箱 node 类工具建出的节点额外带工具标签和专用占位文案；
 * 文本：和图片面板同一套骨架（右上 ⤢ + 提示词 + 底栏），只是底栏只有型号。
 * 音频：第一行是停顿 / 语气词插入；底栏型号 + 音色 + 参数（后两个只有悬停提示，不展开）。
 * 「生成」都是假的：节点转生成中，2.5s 后填入演示素材。
 */
export default function GeneratorPanel({ id, kind }: { id: string; kind: Kind }) {
  const nodes = useCanvas((s) => s.nodes)
  const edges = useCanvas((s) => s.edges)
  const self = nodes.find((n) => n.id === id)
  const up = useMemo(() => upstreamOf(id, nodes, edges).filter((n) => n.data.status === 'ready'), [id, nodes, edges])
  const draft = useDraft(id)
  const patch = (p: Partial<Draft>) => useGenerator.getState().patch(id, p)
  const [big, setBig] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { getViewport, setViewport } = useReactFlow()
  // 面板跑出可视区时挪镜头，而不是让它盖住或被裁掉（节点贴边时常见）
  useEffect(() => {
    const t = setTimeout(() => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const dx = r.right > innerWidth - 16 ? innerWidth - 16 - r.right : r.left < 80 ? 80 - r.left : 0
      const dy = r.bottom > innerHeight - 16 ? Math.max(innerHeight - 16 - r.bottom, 90 - (r.top - 260)) : 0
      if (!dx && !dy) return
      const v = getViewport()
      void setViewport({ ...v, x: v.x + dx, y: v.y + Math.min(0, dy) }, { duration: 320 })
    }, 60)
    return () => clearTimeout(t)
  }, [id, getViewport, setViewport])
  if (!self) return null
  const busy = self.data.status === 'generating'

  return (
    <div ref={ref} className={`gp gp-${kind} nodrag nopan nowheel` + (busy ? ' busy' : '')} onKeyDown={(e) => e.stopPropagation()}>
      {kind === 'video' && <VideoBody self={self} up={up} draft={draft} patch={patch} big={big} setBig={setBig} />}
      {kind === 'image' && <ImageBody self={self} up={up} draft={draft} patch={patch} big={big} setBig={setBig} />}
      {kind === 'text' && <TextBody self={self} draft={draft} patch={patch} big={big} setBig={setBig} />}
      {kind === 'audio' && <AudioBody self={self} draft={draft} patch={patch} big={big} setBig={setBig} />}
    </div>
  )
}

interface BodyProps { self: CNode; up: CNode[]; draft: Draft; patch: (p: Partial<Draft>) => void; big: boolean; setBig: (v: boolean) => void }

const Grow = ({ big, setBig }: { big: boolean; setBig: (v: boolean) => void }) => (
  <button className={'gp-grow' + (big ? ' on' : '')} title={big ? '收起' : '展开输入框'} aria-label={big ? '收起输入框' : '展开输入框'} onClick={() => setBig(!big)}>
    {big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
  </button>
)

function Cost({ value }: { value: number }) {
  return (
    <span className="gp-cost">
      <Sparkle size={17} fill="#93a8f2" color="#93a8f2" /><b>{value}</b>星钻
    </span>
  )
}

function Send({ busy, onClick, disabled, title }: { busy: boolean; onClick: () => void; disabled?: boolean; title?: string }) {
  return (
    <button className={'gp-send' + (busy ? ' busy' : '')} aria-disabled={busy || disabled || undefined} title={title}
      onClick={() => { if (!busy && !disabled) onClick() }}>
      {busy ? <><span className="spin" />生成中</> : '生成'}
    </button>
  )
}

/* ─────────────── 视频 ─────────────── */
function VideoBody({ self, up, draft, patch, big, setBig }: BodyProps) {
  const nodes = useCanvas((s) => s.nodes)
  const edges = useCanvas((s) => s.edges)
  const modes = availableModes(self.id, nodes, edges)
  const inferred = inferMode(self.id, nodes, edges)
  const mode = draft.mode && modes.includes(draft.mode) ? draft.mode : inferred
  const [picker, setPicker] = useState(false)
  const model = videoModelById(draft.videoModel)
  const srcVideo = self.data.focus ? self : up.find((n) => n.type === 'video')
  const follow = mode === 'edit' || mode === 'extend'
  const items = self.data.focus ? [self, ...up.filter((n) => n.type !== 'video')] : up

  const generate = () => {
    const c = useCanvas.getState()
    const d = srcVideo?.data
    const v = d?.src ? { src: d.src, poster: d.poster, dur: d.dur ?? 5, w: d.w, h: d.h } : videos.livingRoom
    c.snapshot()
    c.fakeGenerate(self.id, { ...v, label: 'AI生成', focus: undefined })
    useUi.getState().showToast(`已开始生成「${self.data.name}」✦${model.price}`, undefined, 2600)
  }

  return (
    <>
      <div className={'gp-tabrow' + (items.length ? '' : ' solo')}>
        <MaterialRow mode={mode} items={items} swapped={draft.swapped} onSwap={() => patch({ swapped: !draft.swapped })} />
        <div className="gp-tabend">
          <ModeTabs mode={mode} modes={modes} onPick={(m) => patch({ mode: m })} />
          <i className="gp-tabrow-sep" />
          <Grow big={big} setBig={setBig} />
        </div>
      </div>
      <PromptBox value={draft.prompt} onChange={(prompt) => patch({ prompt })} placeholder={modePlaceholder(mode)} big={big} />
      <div className="gp-bot">
        <div className="gp-botL">
          <div className="gp-mdl-wrap">
            <ModelButton name={model.name} recommended={model.recommended} open={picker} onClick={() => setPicker(!picker)} />
            {picker && <VideoModelPicker value={model.id} onPick={(videoModel) => patch({ videoModel })} onClose={() => setPicker(false)} />}
          </div>
          <Field icon={<MonitorPlay size={15} />} label={draft.res} options={['480p', '720p', '1080p']} value={draft.res} onChange={(res) => patch({ res })} />
          {follow
            ? <Field follow={mode === 'edit'} icon={<Clock size={15} />} label={mode === 'edit' ? `随原片 · ${srcVideo?.data.dur ?? 5.1}s` : draft.dur} options={mode === 'extend' ? ['3s', '5s', '8s', '10s'] : undefined} value={draft.dur} onChange={(dur) => patch({ dur })} />
            : <Field icon={<Clock size={15} />} label={draft.dur} options={['4s', '5s', '8s', '10s', '15s']} value={draft.dur} onChange={(dur) => patch({ dur })} />}
          {follow || mode === 'firstlast'
            ? <Field follow icon={<RatioBox ratio="16:9" loose />} label={mode === 'firstlast' ? '随首帧' : '随原片'} />
            : <Field icon={<RatioBox ratio={draft.ratio} />} label={draft.ratio} options={['16:9', '9:16', '1:1', '4:3', '21:9']} value={draft.ratio} onChange={(ratio) => patch({ ratio })} />}
          <button className={'gp-field ic' + (draft.audio ? '' : ' off')} role="switch" aria-checked={draft.audio} title={draft.audio ? '生成声音：开' : '生成声音：关'}
            onClick={() => patch({ audio: !draft.audio })}>
            {draft.audio ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
        <div className="gp-botR">
          <Cost value={model.price} />
          <Send busy={self.data.status === 'generating'} onClick={generate} />
        </div>
      </div>
    </>
  )
}

/* ─────────────── 图片 ─────────────── */
export const RESULT_POOL = [photos.lakeTree, photos.mistMountain, photos.valley, photos.fern]

function ImageBody({ self, up, draft, patch, big, setBig }: BodyProps) {
  const tool = self.data.tool ? toolByKey(self.data.tool) : undefined
  const model = imageModelById(draft.imageModel)
  const source = up.find((n) => n.type === 'image')
  const error = tool ? validatePrompt(tool, draft.prompt, !!source) : undefined
  const [tried, setTried] = useState(false)
  const cost = price(model, draft.imgSize, draft.imgCount)
  const design = tool?.feature === 'design'

  const generate = () => {
    setTried(true)
    if (error) return
    const c = useCanvas.getState()
    c.snapshot()
    if (tool && source) c.fakeGenerate(self.id, toolResult(tool, source))
    else {
      const p = RESULT_POOL[Math.floor(Math.random() * RESULT_POOL.length)]
      c.fakeGenerate(self.id, { src: p.src, w: p.w, h: p.h, label: 'AI生成' })
    }
    useUi.getState().showToast(`已开始生成「${self.data.name}」✦${cost}`, undefined, 2600)
  }

  return (
    <>
      <div className={'gp-tabrow' + (up.length ? '' : ' solo')}>
        <MaterialRow mode="image" items={up} />
        <div className="gp-tabend"><Grow big={big} setBig={setBig} /></div>
      </div>
      <PromptBox value={draft.prompt} onChange={(prompt) => patch({ prompt })} big={big}
        placeholder={tool?.placeholder ?? ordinaryPlaceholder}
        prefix={tool && (
          <span className="tool-tag">{tool.name}
            <button aria-label={`移除${tool.name}`} title="移除工具，回到普通生图"
              onClick={() => useCanvas.getState().updateNode(self.id, { tool: undefined })}><X size={11} /></button>
          </span>
        )} />
      {tried && error && <p className="gp-err" role="alert">{error}</p>}
      <div className="gp-bot">
        <div className="gp-botL">
          <Select up className="gp-mdl-sel" value={model.id} onChange={(imageModel) => patch({ imageModel, imgSize: imageModelById(imageModel).sizes[0] })}
            options={imageModels.map((m) => ({ value: m.id, label: m.name, tag: m.recommended ? '推荐' : undefined }))}
            render={(cur, open) => <ModelButton name={cur?.label ?? ''} recommended={!!cur?.tag} open={open} caret />} />
          <Field icon={<MonitorPlay size={15} />} label={draft.imgSize} options={design ? undefined : model.sizes} value={draft.imgSize} onChange={(imgSize) => patch({ imgSize })} />
          <Field icon={<RatioBox ratio={draft.imgRatio} />} label={draft.imgRatio} options={design ? undefined : model.ratios} value={draft.imgRatio} onChange={(imgRatio) => patch({ imgRatio })} />
          {!design && <Field icon={<Images size={15} />} label={`${draft.imgCount}张`} options={['1张', '2张', '4张']} value={`${draft.imgCount}张`} onChange={(v) => patch({ imgCount: parseInt(v) })} />}
          <Field cam icon={<Camera size={12} />} label="摄像机" disabled title={tool ? cameraHint(tool) : '摄像机参数（示意）'} />
        </div>
        <div className="gp-botR">
          <Cost value={cost} />
          <Send busy={self.data.status === 'generating'} onClick={generate} title={tried ? error : undefined} />
        </div>
      </div>
    </>
  )
}

/* ─────────────── 文本 ─────────────── */
export const SAMPLE_TEXT = '「你回来了。」她没有抬头，只把茶杯往他那边推了推。\n他站在门口很久，最后只说：「雨很大。」\n——三个结尾版本：克制 / 留白 / 回转，已按力度由轻到重排列。'

function TextBody({ self, draft, patch, big, setBig }: Omit<BodyProps, 'up'>) {
  const model = textModelById(draft.textModel)
  const generate = () => {
    const c = useCanvas.getState()
    c.snapshot()
    c.fakeGenerate(self.id, { text: SAMPLE_TEXT }, 1800)
  }
  return (
    <>
      <div className="gp-tabrow solo"><div className="gp-tabend"><Grow big={big} setBig={setBig} /></div></div>
      <PromptBox value={draft.prompt} onChange={(prompt) => patch({ prompt })} big={big}
        placeholder="帮我把这段重逢对白润色得更克制一些，保留情感拉扯，并额外给我 3 个不同力度的结尾版本。输入 @ 可引用上游素材" />
      <div className="gp-bot">
        <div className="gp-botL">
          <Select up className="gp-mdl-sel" value={model.id} onChange={(textModel) => patch({ textModel })}
            options={textModels.map((m) => ({ value: m.id, label: m.name, tag: m.recommended ? '推荐' : undefined }))}
            render={(cur, open) => <ModelButton name={cur?.label ?? ''} open={open} caret />} />
        </div>
        <div className="gp-botR">
          <Cost value={model.price} />
          <Send busy={self.data.status === 'generating'} onClick={generate} />
        </div>
      </div>
    </>
  )
}

/* ─────────────── 音频 ─────────────── */
function AudioBody({ self, draft, patch, big, setBig }: Omit<BodyProps, 'up'>) {
  const model = audioModelById(draft.audioModel)
  const [picker, setPicker] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  // 插在光标处（没聚焦过就接在末尾），插完光标停在标记后面
  const insert = (tag: string) => {
    const el = input.current
    const v = draft.prompt
    const at = el && document.activeElement === el ? el.selectionStart : v.length
    patch({ prompt: v.slice(0, at) + tag + v.slice(at) })
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + tag.length, at + tag.length) })
  }
  const generate = () => {
    if (!draft.prompt.trim()) { useUi.getState().showToast('先写要合成的台词', undefined, 2000); return }
    const c = useCanvas.getState()
    c.snapshot()
    // 演示：按台词长度估一个时长（约 4.5 字 / 秒）
    const dur = Math.max(1.5, +(draft.prompt.replace(/<#[\d.]+#>|\([^)]*\)/g, '').length / 4.5).toFixed(1))
    c.fakeGenerate(self.id, { src: undefined, dur, label: 'AI生成' }, 2000)
    useUi.getState().showToast(`已开始合成「${self.data.name}」✦${model.price}`, undefined, 2600)
  }
  return (
    <>
      <div className="gp-tabrow">
        <div className="au-inserts">
          <PauseInsert onInsert={insert} />
          <InterjectionInsert onInsert={insert} />
        </div>
        <div className="gp-tabend"><Grow big={big} setBig={setBig} /></div>
      </div>
      <PromptBox inputRef={input} value={draft.prompt} onChange={(prompt) => patch({ prompt })} big={big}
        placeholder="输入要合成的台词，可在任意位置插入停顿和语气词" />
      <div className="gp-bot">
        <div className="gp-botL">
          <div className="gp-mdl-wrap">
            <ModelButton name={model.name} recommended={model.recommended} open={picker} caret onClick={() => setPicker(!picker)} />
            {picker && <VideoModelPicker models={audioModels} value={model.id} onPick={(audioModel) => patch({ audioModel })} onClose={() => setPicker(false)} />}
          </div>
          <VoiceField value={draft.voice} />
          <AudioParamsButton />
        </div>
        <div className="gp-botR">
          <Cost value={model.price} />
          <Send busy={self.data.status === 'generating'} onClick={generate} />
        </div>
      </div>
    </>
  )
}
