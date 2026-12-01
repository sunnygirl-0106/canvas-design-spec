import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './home/HomePage'
import CanvasPage from './canvas/CanvasPage'

/** Hash 路由：打包后是纯静态文件，放到任何子路径下都能直接打开 */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/canvas" element={<CanvasPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}
