// Small local server: `npm start`, then open http://localhost:8765
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('.', import.meta.url)), port = Number(process.env.PORT) || 8765;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = normalize(join(root, decodeURIComponent(pathname), pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root) || file.slice(root.length).split(sep).some(p => p.startsWith('.'))) throw 0;
    let body = await readFile(file);
    const zip = /\.(html|js|css|svg|webmanifest)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '');
    if (zip) body = gzipSync(body);
    res.writeHead(200, { ...(zip && { 'content-encoding': 'gzip' }), 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
}).listen(port, 'localhost', () => console.log(`PingPong is on http://localhost:${port}`));
