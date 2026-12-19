import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    // Three's WebGL renderer is the only large dependency loaded by this scene.
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
})
