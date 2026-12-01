import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ReactFlowProvider } from '@xyflow/react'
import { exampleGroupId, loadScene, loadToolboxCanvas } from '../data/scenes'
import { isEntryKey } from '../data/tools'
import Canvas from './Canvas'
import '../styles/app.css'

/** 画布页：?tool=<key> 从首页工具箱跳进来；?scene=<key> 打开一个对照设计稿的演示场景 */
export default function CanvasPage() {
  const [params] = useSearchParams()
  const tool = params.get('tool')
  const scene = params.get('scene')
  useEffect(() => {
    if (tool && isEntryKey(tool)) loadToolboxCanvas()
    else loadScene(scene ?? 'main')
  }, [tool, scene])
  return (
    <div className="canvas-page">
      {/* key：换场景时整块重挂，视口跟着重新对焦 */}
      <ReactFlowProvider key={`${tool}|${scene}`}>
        <Canvas focusGroup={tool && isEntryKey(tool) ? exampleGroupId(tool) : undefined} />
      </ReactFlowProvider>
    </div>
  )
}
