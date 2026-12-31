import type { APIRoute } from 'astro';
import { brand } from '../config/brand';
import { messages } from '../lib/i18n';
import { asset, page } from '../lib/paths';
import { langPaths } from '../lib/city';
import type { Lang } from '../domain/types';
export const getStaticPaths = langPaths;
export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;
  return new Response(JSON.stringify({
    name: `${brand.name} ${brand.nameTh}`, short_name: lang === 'th' ? brand.nameTh : brand.name, description: messages(lang).meta.home[1], lang, id: page(lang), start_url: page(lang), scope: asset(''), display: 'standalone', background_color: '#FFFFFF', theme_color: '#FFFFFF',
    icons: [192, 512].map((n) => ({ src: asset(`icons/icon-${n}.png`), sizes: `${n}x${n}`, type: 'image/png' })).concat([{ src: asset('icons/maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' } as any]),
  }), { headers: { 'Content-Type': 'application/manifest+json' } });
};
