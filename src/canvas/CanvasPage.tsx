import { useEffect } from 'react'
import { useGenerator } from '../store/generator'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ReactFlowProvider } from '@xyflow/react'
import { exampleGroupId, loadScene, loadToolboxCanvas } from '../data/scenes'
import { isEntryKey } from '../data/tools'
import Canvas from './Canvas'
import '../styles/app.css'

/** 画布页：?tool=<key> 从首页工具箱跳进来；?scene=<key> 打开一个对照设计稿的演示场景 */
export default function CanvasPage() {
  const [params] = useSearchParams()
  const { state } = useLocation()
  const tool = params.get('tool')
  const scene = params.get('scene')
  useEffect(() => {
    if (tool && isEntryKey(tool)) loadToolboxCanvas()
    else {
      loadScene(scene ?? 'main')
      if (scene === 't2v' && typeof state?.prompt === 'string' && typeof state?.ratio === 'string') {
        useGenerator.getState().patch('VIDA', { prompt: state.prompt, ratio: state.ratio })
      }
    }
  }, [tool, scene, state])
  return (
    <div className="canvas-page">
      {/* key：换场景时整块重挂，视口跟着重新对焦 */}
      <ReactFlowProvider key={`${tool}|${scene}`}>
        <Canvas focusGroup={tool && isEntryKey(tool) ? exampleGroupId(tool) : undefined} />
      </ReactFlowProvider>
    </div>
  )
}
