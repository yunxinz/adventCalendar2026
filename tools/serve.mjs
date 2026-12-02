// Serves the page on the local network, to look at it on a phone that is on the same Wi-Fi.
//   node tools/serve.mjs [port]        8080 by default; name another one if this is taken
// The addresses to open are printed at the start. Only the page's own files are served: the originals in pictures/, the
// working files and the repository's insides stay out of reach. Ctrl-C stops it.
import { createServer } from 'node:http';
import { createReadStream, statSync, realpathSync } from 'node:fs';
import { join, resolve, sep, extname, dirname } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..'));
const port = Number(process.argv[2] || 8080);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2',
};
const keptOut = new Set(['pictures', '.git', '.taste-skill', '.claude', 'node_modules']);

// the file behind an address, or null when there is none to serve
function fileAt(urlPath) {
  let parts;
  try { parts = decodeURIComponent(urlPath).split('/').filter(Boolean); } catch { return null; }
  // the root is the page itself; a hidden or kept-out folder anywhere in the way means no file
  if (parts.some((part) => keptOut.has(part) || part.startsWith('.'))) return null;
  let file = resolve(root, ...parts);
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    // a link leading out of the folder is not served either
    file = realpathSync(file);
  } catch { return null; }
  return file.startsWith(root + sep) ? file : null;
}

createServer((req, res) => {
  let file;
  try { file = fileAt(new URL(req.url, 'http://x').pathname); } catch { file = null; }
  if (!file) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); res.end('not found'); return; }
  const { size } = statSync(file);
  const head = { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
  // a browser asking for part of a song or a photograph (Safari does) gets that part
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    const from = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const to = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (from <= to && from < size) {
      res.writeHead(206, { ...head, 'content-range': `bytes ${from}-${to}/${size}`, 'content-length': to - from + 1 });
      createReadStream(file, { start: from, end: to }).on('error', () => res.destroy()).pipe(res);
      return;
    }
    res.writeHead(416, { 'content-range': `bytes */${size}` }); res.end(); return;
  }
  res.writeHead(200, { ...head, 'content-length': size });
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`Port ${port} is taken. Name another one: node tools/serve.mjs 8081`);
  else console.error(err);
  process.exit(1);
}).listen(port, () => {
  const phones = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal);
  console.log(`The page is served from ${root}`);
  for (const i of phones) console.log(`  http://${i.address}:${port}/     on a phone of the same network  (?admin opens every door)`);
  console.log(`  http://localhost:${port}/     on this computer`);
  console.log('Ctrl-C stops it.');
});
