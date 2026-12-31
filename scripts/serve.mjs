// Serves a built folder the way GitHub Pages does: under the base path, with 404.html for anything missing.
// Usage: node scripts/serve.mjs [folder] [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
const [, , dir = 'dist', port = '4323'] = process.argv, root = resolve(dir), base = (process.env.BASE_PATH ?? '/derndee').replace(/\/$/, '');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
createServer(async (q, r) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), send = async (f, code = 200) => { r.writeHead(code, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(await readFile(f)); };
  try {
    if (!path.startsWith(base + '/')) throw 0;
    let f = join(root, normalize(path.slice(base.length))); if (!f.startsWith(root)) throw 0;
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    await stat(f); await send(f);
  } catch { await send(join(root, '404.html'), 404).catch(() => r.end()); }
}).listen(+port, () => console.log(`http://localhost:${port}${base}/`));
