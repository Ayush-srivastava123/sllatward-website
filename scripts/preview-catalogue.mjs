import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { productThumbnails } from './product-thumbnails.mjs';

const root = fileURLToPath(new URL('../_site/', import.meta.url));
const content = fileURLToPath(new URL('../content/products/', import.meta.url));
const port = 8766;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
};

await fs.access(path.join(root, 'admin', 'index.html'));
http.createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405).end();
      return;
    }
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/admin/product-thumbnails.json') {
      response.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' })
        .end(request.method === 'HEAD' ? undefined : JSON.stringify(productThumbnails(content)));
      return;
    }
    let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    const relative = path.relative(root, file);
    if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      response.writeHead(403).end();
      return;
    }
    if ((await fs.stat(file)).isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        response.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
        return;
      }
      file = path.join(file, 'index.html');
    }
    const data = await fs.readFile(file);
    response.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(404).end('File not found');
  }
}).listen(port, '127.0.0.1', async () => {
  const admin = `http://127.0.0.1:${port}/admin/`;
  const result = await fetch(admin);
  if (!result.ok) throw new Error(`Admin preview failed to load: HTTP ${result.status}`);
  console.log(`Admin preview: ${admin}`);
});
