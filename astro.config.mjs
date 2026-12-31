import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  site: process.env.SITE_URL || 'https://alexanderjoo-max.github.io',
  base: process.env.BASE_PATH || '/derndee',
  trailingSlash: 'always',
  integrations: [preact()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' },
});
