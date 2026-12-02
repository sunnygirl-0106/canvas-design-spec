# phanthy-canvas · 画布设计语言统一

PhanthyMovie 画布的前端原型仓库：把 Figma「02 · 画布页面」、文本节点（`../text-node-7a.html`）与文本节点打组（`../文本节点打组-1b.html`）的设计元素统一做成可交互的 React 应用；首页「工具箱」悬浮窗接入 `工具箱功能更新/demo` 里真正实现的工具。

> 只做设计元素与轻交互：不做真实的视频编辑 / 延长视频，「生成」都是假的（2.5s 后填入演示素材）。

## 启动

```bash
npm install
npm run dev      # http://localhost:5290
npm test         # vitest
npm run build    # 产物在 dist/，相对路径，可直接静态托管
```

## 页面

| 路由 | 说明 |
|---|---|
| `#/` | 深色创作首页。点击侧栏「工具箱」展开分类卡片，可见卡片自动循环播放示例视频，点击卡片进入对应画布 |
| `#/canvas?tool=<key>` | 首页工具箱的 25 个入口共用一张画布，点击入口定位到对应的示例分组，左侧是使用说明，右侧是原图与连线指向的结果。 |
| `#/canvas?scene=<key>` | 对照设计稿的演示场景，直接改地址栏里的 key 切换 |

场景对照：`main`（Figma 01/07）、`firstlast`（02）、`t2v`（03）、`omni`（04）、`extend`（05）、`edit`（06）、`image`（08）、`text`（7a）、`group`（1b）、`empty`。

## 画布能力

- **节点**：文本 / 图片 / 视频 / 分组。右键空白处或左侧 `+` → 添加节点；拖文件进画布；点节点右侧 ⊕ 在右边新建同类节点并连线；双击节点名重命名。
- **连线**：从 ⊕ 拖出；渐变虚线流动；悬停线出剪刀断开；悬停节点时相关连线点亮。
- **文本节点**（7a/1b）：切角 + 折角卡片，双击编辑，悬停卡片时右上浮出 ⤢ 大屏编辑；选中时上方显示与图片 / 视频统一的玻璃胶囊工具条，依次为颜色、正文（段落样式）、加粗、斜体、下划线，下方显示文本生成面板（提示词 15.5/1.7、最低 118，照 7a）。
- **打组**（1b 抬升面板）：多选后 ⌘G 或右键「打组」，⇧⌘G 解组；组名外置可改名，选中出四角方点（可缩放）+ 组正上方居中的工具条：背景色 ▾ / 排列 ▾（横向 · 纵向 · 宫格）｜ 整组执行（按连线分批假生成）/ 解组 / 批量下载。工具条图标自绘在 `nodes/groupIcons.tsx`，和组名图标同一套笔画。
- **生成面板**（Figma GeneratorPanel）：视频按上游素材推断模式（编辑 / 延长 / 首尾帧 / 全能参考 / 文生视频，悬停胶囊可切），模型浮层（Figma 07），分辨率 / 时长 / 比例 / 声音；图片、文本各自的底栏。
- **视频局部编辑**（Figma 06）：选中有画面的视频 → 工具栏「编辑视频」，长出专注态节点：框选 / 画笔标记、指定片段开关、时间轴区间拖拽。
- **图片工具栏 + 工具箱**：反推 / 抠图 / 洗图 / 720全景 出结果节点；工具箱走 demo 的完整流程 —— one 类出结果 + 可撤销提示，node 类建空节点（虚线框 + 示例视频）后在面板补充提示词；源图对得上出真实结果，否则出「示意」。
- **节点工具栏动效**（照 demo-canvas `.vtool`）：按钮悬停 / 展开亮起渐变底并软弹一次（scale .975→1.032→1，.34s），按下轻沉 .975。
- **左侧工具条**：全圆角竖轨（暖白添加钮 ｜ 框选 / 抓手合成一枚、平时不亮，悬停向右弹出二选一胶囊 ｜ 素材 / 模板 / 历史 ｜ 快捷键），悬停右侧浮出名字。
- **顶栏**：返回 · 项目名 ｜ 画布名 · 分享 · 已同步（云 + 勾）；右侧 2 人在线（叠放照片头像 + 珠光在线点）·〔星钻余额 ｜ 充值〕·〔使用指南（下拉：产品手册 / 联系我们）｜ 通知〕· 头像。图标都在 `canvas/chromeIcons.tsx`，示意头像在 `public/media/avatars/`。
- **左下缩放条**：同一套全圆角 60 高条：地图（开关小地图，可拖动定位，右上角适应画面）· 整理（网格吸附）｜ − 百分比 +。
- **快捷键**：⌘Z/⇧⌘Z、⌘C/⌘V、⌘G/⇧⌘G、⌫、Esc、V/H（框选 / 抓手）、?（快捷键面板），左侧键盘图标可查看。

## 目录

```
src/
  data/       tools（16 个工具）· models · demoAssets · media · scenes（演示场景）
  logic/      params（工具参数默认值 / 价格 / 校验）
  store/      canvas（节点、连线、打组、撤销、假生成）· generator（面板草稿、模式推断）· ui
  home/       首页 + 工具箱浮层
  canvas/     Canvas · TopBar · LeftDock · ZoomBar · 右键 / 添加菜单 · 浮层 · edges/DashedEdge
  nodes/      NodeShell · Text/Image/Video/GroupNode · ImageToolbar · GroupToolbar（+ groupIcons / groupActions）· ColorToolbar · FocusEditor
  toolbox/    ToolboxMenu · ToolParameterPage · runTool
  generator/  GeneratorPanel · parts（素材行 / 模式胶囊 / 提示词 / 字段 / 模型浮层）
  styles/     tokens.css（统一 token）· app.css · home.css
public/media/ toolbox/（工具箱 demo 素材）· canvas/（demo-canvas 素材）
```

工具箱示例复用 `data/tools.ts` 的说明与 `data/demoAssets.ts` 的原图、结果图配置，画布布局在 `data/scenes.ts`。

配色：画布上的节点 / 组 / 面板 / 工具条统一用一套中性灰（不偏绿）；图片 / 视频节点圆角 8、细描边、和文本卡同一层投影，空态中间只放一枚小方块图标。

扩展新交互时：状态加在 `store/`，演示数据加在 `data/scenes.ts`，颜色 / 圆角 / 阴影统一从 `styles/tokens.css` 取。
