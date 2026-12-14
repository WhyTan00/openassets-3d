import { copyFileSync, createReadStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

function syncLaunchDemoPlugin(): Plugin {
  const demoSrcDir = resolve(__dirname, 'examples/launch-demo');
  const outDemoDir = resolve(__dirname, 'dist-web/demo');
  const demoFiles = ['openassets-3d-launch-demo.mp4', 'demo-frame.png'];

  return {
    name: 'openassets-sync-launch-demo',
    configureServer(server) {
      server.middlewares.use('/demo', (req, res, next) => {
        const cleanName = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (!demoFiles.includes(cleanName)) return next();
        const filePath = resolve(demoSrcDir, cleanName);
        if (!existsSync(filePath)) return next();
        const stat = statSync(filePath);
        res.setHeader(
          'Content-Type',
          cleanName.endsWith('.mp4') ? 'video/mp4' : 'image/png',
        );
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Length', String(stat.size));
        createReadStream(filePath).pipe(res);
      });
    },
    closeBundle() {
      mkdirSync(outDemoDir, { recursive: true });
      for (const file of demoFiles) {
        const src = resolve(demoSrcDir, file);
        if (existsSync(src)) {
          copyFileSync(src, resolve(outDemoDir, file));
        }
      }
    },
  };
}

export default defineConfig({
  root: resolve(__dirname, 'studio'),
  base: './',
  publicDir: resolve(__dirname, 'public'),
  plugins: [syncLaunchDemoPlugin()],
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
