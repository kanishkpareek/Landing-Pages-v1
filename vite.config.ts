import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      tailwindcss(),
      {
        name: 'minify-index-html',
        apply: 'build',
        transformIndexHtml(html: string): string {
          return html
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/>\s*\r?\n\s*(?=<\/?(?:html|head|body|meta|link|title|script|noscript|header|main|footer|section|article|nav|div|ul|ol|li|table|thead|tbody|tr|td|th|form|select|optgroup|option|h[1-6]|p|video|svg|path|rect|circle|line|polyline|polygon)\b)/gi, '>')
            .replace(/\r?\n\s+/g, ' ')
            .replace(/\s{2,}/g, ' ')
            .trim();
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
