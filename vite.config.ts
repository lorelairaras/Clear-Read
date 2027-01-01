import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { collectLicenses } from './scripts/licenses.ts';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

/** Writes sw.js with the exact list of built files, so the app opens without a connection. */
function offline(): Plugin {
  return {
    name: 'clearread-offline',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Large reading files are saved the first time they are needed, not up front.
      const files = Object.keys(bundle).filter((name) => !/pdf|mammoth|heldout|dev[-_]/i.test(name) && !name.endsWith('.map'));
      const list = ['./', './early.js', './manifest.webmanifest', './icons/icon.svg', ...files.filter((name) => name !== 'index.html').map((name) => `./${name}`)];
      const id = createHash('sha256').update(JSON.stringify(list)).update(readFileSync('public/early.js')).update(String((bundle['index.html'] as { source?: unknown } | undefined)?.source ?? '')).digest('hex').slice(0, 12);
      const source = readFileSync('src/sw.js', 'utf8').replace('__CACHE_ID__', `${version}-${id}`).replace('__FILES__', JSON.stringify(list));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

/** Makes the license list at each build, from what is really installed. */
function licenses(): Plugin {
  return {
    name: 'clearread-licenses',
    resolveId: (id) => (id === 'virtual:licenses' ? '\0licenses' : undefined),
    load: (id) => (id === '\0licenses' ? `export default ${JSON.stringify(collectLicenses())}` : undefined),
  };
}

export default defineConfig({
  // Relative addresses work at any path, including /Clear-Read/ on GitHub Pages.
  base: './',
  plugins: [react(), licenses(), offline()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  build: { target: 'es2023', chunkSizeWarningLimit: 900 },
});
