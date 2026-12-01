import { History } from 'lucide-react'
import { useUi } from '../store/ui'
import { TOOL_GROUPS, toolByKey, tools } from '../data/tools'
import ToolParameterPage from './ToolParameterPage'

/** 工具箱菜单：分镜 / 设定图 / 画质光影 两列网格，画面推演单独一行；点一个进参数页 */
export default function ToolboxMenu({ nodeId }: { nodeId: string }) {
  const toolKey = useUi((s) => s.toolbox?.tool)
  const open = (key?: (typeof tools)[number]['key']) => useUi.getState().openToolbox(nodeId, key)
  const tool = toolKey ? toolByKey(toolKey) : undefined

  return (
    <div className="overlay itool-box" role="dialog" aria-label="工具箱菜单">
      {tool ? (
        <ToolParameterPage key={tool.key} tool={tool} nodeId={nodeId} onBack={() => open()} />
      ) : (
        TOOL_GROUPS.map((g) => {
          const items = tools.filter((t) => t.group === g)
          return (
            <section key={g}>
              <h4>{g}</h4>
              {g === '画面推演' ? (
                <div className="itool-infer">
                  <span className="itool-tile"><History size={15} /></span>
                  {items.map((t) => <button key={t.key} onClick={() => open(t.key)}>{t.name}</button>)}
                </div>
              ) : (
                <div className="itool-box-grid">
                  {items.map((t) => (
                    <button key={t.key} onClick={() => open(t.key)}>
                      <span className="itool-tile"><t.icon size={15} /></span>
                      <span>{t.name}</span>
                      {t.beta && <i className="itool-beta">beta</i>}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )
        })
      )}
    </div>
  )
}
