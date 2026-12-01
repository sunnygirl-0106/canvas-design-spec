/** public/media 下的静态素材地址（base 为相对路径，部署到子目录也能找到） */
export const media = (path: string) => `${import.meta.env.BASE_URL}media/${path}`

/** 画布演示用的素材：图片、视频与封面 */
export const photos = {
  nightSky: { src: media('canvas/reference-1.jpg'), w: 640, h: 400 },
  snowMountain: { src: media('canvas/reference-2.jpg'), w: 640, h: 400 },
  fern: { src: media('canvas/reference-3.jpg'), w: 640, h: 400 },
  mistMountain: { src: media('canvas/reference-4.jpg'), w: 640, h: 400 },
  lakeTree: { src: media('canvas/reference-5.jpg'), w: 640, h: 400 },
  valley: { src: media('canvas/reference-6.jpg'), w: 640, h: 400 },
  catPhone: { src: media('canvas/reference-7.jpg'), w: 450, h: 800 },
  kitten: { src: media('canvas/reference-8.jpg'), w: 450, h: 800 },
}

export interface VideoAsset { src: string; poster: string; dur: number; w: number; h: number }
export const videos = {
  livingRoom: { src: media('canvas/S2JS_wm.mp4'), poster: media('canvas/poster-S2JS.jpg'), dur: 5.1, w: 1280, h: 720 },
  kitten: { src: media('canvas/video-9.mp4'), poster: media('canvas/poster-video-9.jpg'), dur: 5.1, w: 720, h: 1280 },
  garden: { src: media('canvas/video-10.mp4'), poster: media('canvas/poster-video-10.jpg'), dur: 5.1, w: 720, h: 1280 },
} satisfies Record<string, VideoAsset>

/** 顶栏头像（从人像特写 / 角色立绘裁出来的示意头像） */
export const avatars = {
  me: { src: media('avatars/avatar-a.jpg'), name: '我' },
  mate: { src: media('avatars/avatar-b.jpg'), name: '小林' },
}
