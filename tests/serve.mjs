import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';

const types = {
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const path =
        new URL(req.url, 'http://localhost').pathname.replace(/^\/(teach-me-wrong\/)?/, '') ||
        'index.html';
      if (!/^[a-zA-Z0-9._/-]+$/.test(path) || path.includes('..') || !types[extname(path)])
        throw Error();
      const data = await readFile(new URL('../' + path, import.meta.url));
      res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve(Number(process.env.PORT || 4173));
  console.log('http://127.0.0.1:' + s.address().port + '/teach-me-wrong/');
}
