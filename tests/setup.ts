import '@testing-library/jest-dom/vitest'

// jsdom 没有 ResizeObserver / matchMedia，React Flow 和部分浮层会用到
class RO { observe() {} unobserve() {} disconnect() {} }
;(globalThis as any).ResizeObserver ??= RO
window.matchMedia ??= ((q: string) => ({ matches: false, media: q, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false })) as any
