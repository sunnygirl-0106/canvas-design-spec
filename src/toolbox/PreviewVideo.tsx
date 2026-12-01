import type { DemoAsset } from '../data/demoAssets'

/** 说明卡 / 参数页里的 16:9 循环示例视频 */
export default function PreviewVideo({ asset }: { asset: DemoAsset }) {
  return (
    <div className="pv">
      <video key={asset.video} src={asset.video} poster={asset.poster} autoPlay muted loop playsInline />
    </div>
  )
}
