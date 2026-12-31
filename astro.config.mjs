import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

const map = new URL(process.env.PUBLIC_MAP_STYLE_URL || 'https://tiles.openfreemap.org').origin;
export default defineConfig({
  site: process.env.SITE_URL || 'https://alexanderjoo-max.github.io',
  base: process.env.BASE_PATH || '/derndee',
  trailingSlash: 'always',
  integrations: [preact()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' },
  // Small font files would be embedded in the stylesheet, which font-src 'self' blocks. Always write them as files.
  vite: { build: { assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined) } },
  // Only this site's own code runs, and the only other host it may talk to is the map. Astro adds a hash for each inline script.
  security: { csp: {
    directives: ["default-src 'self'", `img-src 'self' data: blob: ${map}`, `connect-src 'self' ${map}`, "worker-src 'self' blob:", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"],
    styleDirective: { resources: ["'self'", { resource: "'unsafe-inline'", kind: 'attribute' }] },
  } },
});
