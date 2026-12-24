import { defineConfig } from 'astro/config';
import site from './site.config.js';

export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0, target: 'es2022' },
    worker: { format: 'es' },
  },
});
