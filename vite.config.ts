import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from 'tailwindcss'
import { resolve } from 'path'

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        external: ['better-sqlite3'],
      },
    },
    resolve: {
      alias: {
        '@main': resolve('electron/main'),
      },
    },
  },
  preload: {
    plugins: [],
  },
  renderer: {
    plugins: [react()],
    css: {
      postcss: {
        plugins: [tailwindcss()],
      },
    },
    resolve: {
      alias: {
        '@': resolve('src'),
        '@components': resolve('src/components'),
        '@hooks': resolve('src/hooks'),
        '@stores': resolve('src/stores'),
        '@lib': resolve('src/lib'),
        '@types': resolve('src/types'),
        '@styles': resolve('src/styles'),
      },
    },
  },
})
