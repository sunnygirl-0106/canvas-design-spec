import { useRef } from 'react'
import { AudioLines, Box, Clapperboard, Image, Type, Upload, Video } from 'lucide-react'
import type { NodeKind } from '../store/canvas'
import { useDismiss, useMenuPos } from './hooks'
import type { MenuPos } from './ContextMenu'

const ITEMS: { k: NodeKind | null; icon: React.ReactNode; t: string; s: string }[] = [
  { k: 'text', icon: <Type size={17} />, t: '文本', s: '剧本、广告词、品牌文案' },
  { k: 'image', icon: <Image size={17} />, t: '图片', s: '海报、分镜、角色设计' },
  { k: 'video', icon: <Video size={17} />, t: '视频', s: '创意广告、动画、电影' },
  { k: 'audio', icon: <AudioLines size={17} />, t: '音频', s: '配音、旁白、角色台词' },
  { k: null, icon: <Box size={17} />, t: '3D', s: '场景搭建、机位调度' },
  { k: null, icon: <Clapperboard size={17} />, t: '剪辑', s: '多段素材拼接成片' },
]

/** 添加节点菜单：只有文本 / 图片 / 视频 / 音频真正建节点，其余置灰标「即将上线」 */
export default function AddNodeMenu({ pos, onPick, onUpload, onClose }: {
  pos: MenuPos; onPick: (k: NodeKind) => void; onUpload: () => void; onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const p = useMenuPos(ref, pos.x, pos.y)
  useDismiss(ref, onClose)
  return (
    <div ref={ref} className="addm" style={p} role="menu" aria-label="添加节点">
      <h4>添加节点</h4>
      {ITEMS.map((it) => (
        <div key={it.t} role="menuitem" aria-disabled={!it.k || undefined} className={'addm-i' + (it.k ? '' : ' soon')}
          onClick={() => it.k && onPick(it.k)}>
          <span className="addm-ic">{it.icon}</span>
          <span><div className="addm-t">{it.t}{!it.k && <em>即将上线</em>}</div><div className="addm-s">{it.s}</div></span>
        </div>
      ))}
      <h4>添加资源</h4>
      <div className="addm-i" role="menuitem" onClick={onUpload}>
        <span className="addm-ic"><Upload size={17} /></span>
        <span><div className="addm-t">上传</div><div className="addm-s">图片 / 视频 / 音频，也可以直接拖进画布</div></span>
      </div>
    </div>
  )
}
