import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: resolve(__dirname, 'studio'),
  base: './',
  publicDir: resolve(__dirname, 'public'),
  resolve: {
    alias: {
      '@core': resolve(__dirname, 'src/core'),
      '@registry': resolve(__dirname, 'src/registry'),
      '@generated': resolve(__dirname, 'src/generated'),
      '@assets': resolve(__dirname, 'registry/assets'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4173,
    fs: {
      allow: [resolve(__dirname)],
    },
  },
  build: {
    outDir: resolve(__dirname, 'dist-web'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'studio/index.html'),
        render: resolve(__dirname, 'studio/render.html'),
      },
    },
  },
});
