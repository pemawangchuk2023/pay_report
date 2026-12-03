// Serves the static export in out/ with Node's own http module, so previewing
// the built site needs no extra package and no network access.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
const port = Number(process.env.PORT ?? 3000);

const TYPES = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}));

if (!fs.existsSync(root)) {
  console.error('out/ does not exist yet. Run "npm run build" first.');
  process.exit(1);
}

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const target = path.join(root, path.normalize(clean).replace(/^(\.\.(\/|\|$))+/, ''));
  if (!target.startsWith(root)) return null;
  for (const candidate of [target, path.join(target, 'index.html'), `${target}.html`]) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // Not this candidate.
    }
  }
  return null;
}

http
  .createServer((req, res) => {
    const file = resolveFile(req.url ?? '/') ?? path.join(root, '404.html');
    fs.readFile(file, (error, body) => {
      if (error) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      res.writeHead(file.endsWith('404.html') ? 404 : 200, {
        'content-type': TYPES.get(path.extname(file)) ?? 'application/octet-stream',
        'cache-control': 'no-cache',
      });
      res.end(body);
    });
  })
  .listen(port, () => {
    console.log(`Serving out/ at http://localhost:${port}`);
  });
