/**
 * Checks internal links and asset references in every HTML page, plus the
 * URLs in sitemap.xml, against the files in the repo. Run before committing:
 *
 *   node scripts/check-links.mjs
 *
 * Exits with code 1 if anything is missing. Site links are extensionless
 * (cleanUrls), so `/company/about` resolves to `company/about.html`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set([
  'dist', 'node_modules', '.git', '.vercel', '.claude', 'scripts', 'api',
  'components', 'catalogue-pdfs', 'tech-support-docs', 'supabase',
]);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name)) walk(abs, out);
      continue;
    }
    if (e.name.toLowerCase().endsWith('.html')) {
      out.push(path.relative(ROOT, abs).split(path.sep).join('/'));
    }
  }
  return out;
}

const isFile = p => fs.existsSync(p) && fs.statSync(p).isFile();

function resolves(pathname) {
  if (pathname === '/' || pathname === '') return isFile(path.join(ROOT, 'siechem-redesign.html'));
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { return false; }
  const abs = path.normalize(path.join(ROOT, decoded));
  if (!abs.startsWith(ROOT + path.sep)) return false;
  return isFile(abs) || isFile(abs + '.html') || isFile(path.join(abs, 'index.html'));
}

const pages = walk(ROOT).sort();
const broken = [];
let checked = 0;

for (const page of pages) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const re = /(?:href|src)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    let v = m[1].trim();
    if (!v || v.includes('${')) continue;
    if (/^(mailto:|tel:|javascript:|data:|#)/i.test(v)) continue;
    if (/^https?:\/\//i.test(v)) {
      if (!/^https?:\/\/www\.siechem\.in(\/|$)/i.test(v)) continue;
      v = v.replace(/^https?:\/\/www\.siechem\.in/i, '') || '/';
    }
    if (!v.startsWith('/')) continue;
    const pathname = v.split(/[?#]/)[0];
    if (pathname.startsWith('/api/')) continue;
    checked++;
    if (!resolves(pathname)) broken.push(`${page} -> ${v}`);
  }
}

let sitemapChecked = 0;
const sitemapPath = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    sitemapChecked++;
    const p = loc.replace(/^https?:\/\/www\.siechem\.in/i, '') || '/';
    if (!resolves(p)) broken.push(`sitemap.xml -> ${loc}`);
  }
}

if (broken.length) {
  console.error(`Found ${broken.length} broken link(s):`);
  for (const b of broken) console.error('  ' + b);
  process.exit(1);
} else {
  console.log(`OK — ${checked} internal links across ${pages.length} pages and ${sitemapChecked} sitemap URLs all resolve.`);
}
