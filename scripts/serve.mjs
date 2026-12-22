/**
 * Local static server that mirrors Vercel's cleanUrls behaviour
 * (extensionless URLs resolve to the matching .html file).
 *
 *   node scripts/serve.mjs [port]
 *
 * Open http://localhost:8321/ — plain `python -m http.server` cannot
 * resolve extensionless paths.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8321);

// Mirrors the security headers in vercel.json — keep the two in sync.
const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://dailymetalprice.com https://www.dailymetalprice.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://fihlhaqxpiobwfotxsxs.supabase.co https://i.ytimg.com https://dailymetalprice.com https://www.dailymetalprice.com; font-src 'self' data:; media-src 'self' blob:; frame-src 'self' https://www.google.com https://www.youtube-nocookie.com https://dailymetalprice.com https://www.dailymetalprice.com; connect-src 'self' https://api.web3forms.com https://dailymetalprice.com https://www.dailymetalprice.com; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; object-src 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function resolveFile(pathname) {
  if (pathname === '/') return path.join(ROOT, 'siechem-redesign.html');
  const target = path.normalize(path.join(ROOT, pathname));
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) return null;
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return target;
  if (fs.existsSync(target + '.html')) return target + '.html';
  if (fs.existsSync(path.join(target, 'index.html'))) return path.join(target, 'index.html');
  return null;
}

http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    return res.end('Bad request');
  }
  const file = resolveFile(pathname);
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    return res.end('404 Not Found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', ...SECURITY_HEADERS });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Serving site at http://localhost:${PORT}/ (clean URLs enabled)`));
