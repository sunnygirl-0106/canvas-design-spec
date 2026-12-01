/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 相对路径：本地预览和静态托管（GitHub Pages 子路径）都能直接打开
  base: './',
  plugins: [react()],
  server: { port: 5290, open: false },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
  },
})
