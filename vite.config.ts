import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function scanAvionicsDataFolder(dirPath: string) {
  if (!fs.existsSync(dirPath)) {
    return { generatedAt: Date.now(), files: [] as Array<{ name: string; size: number; isGzip: boolean; mtimeMs: number }> };
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files = entries
    .filter((entry) => {
      if (!entry.isFile()) return false;
      const lower = entry.name.toLowerCase();
      if (lower === 'manifest.json') return false;
      return lower.endsWith('.json') || lower.endsWith('.json.gz');
    })
    .map((entry) => {
      const fullPath = path.join(dirPath, entry.name);
      const stat = fs.statSync(fullPath);
      return {
        name: entry.name,
        size: stat.size,
        isGzip: entry.name.toLowerCase().endsWith('.gz'),
        mtimeMs: Math.round(stat.mtimeMs),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  return {
    generatedAt: Date.now(),
    files,
  };
}

export default defineConfig(() => {
  const avionicsDataSrcDir = path.resolve(__dirname, 'public/avionics-data');

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Auto-discovers any .json or .json.gz files uploaded into public/avionics-data/
      // and exposes /avionics-data/manifest.json in both dev and production builds.
      {
        name: 'avionics-data-manifest',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath === '/avionics-data/manifest.json' || urlPath.endsWith('/avionics-data/manifest.json')) {
              const manifest = scanAvionicsDataFolder(avionicsDataSrcDir);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end(JSON.stringify(manifest));
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distAvionicsDir = path.resolve(__dirname, 'dist/avionics-data');
          fs.mkdirSync(distAvionicsDir, { recursive: true });
          const manifest = scanAvionicsDataFolder(avionicsDataSrcDir);
          fs.writeFileSync(
            path.join(distAvionicsDir, 'manifest.json'),
            JSON.stringify(manifest, null, 2),
            'utf-8'
          );
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
