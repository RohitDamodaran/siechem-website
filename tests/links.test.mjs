import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('all internal links, assets and sitemap URLs resolve', () => {
  const out = execFileSync(process.execPath, ['scripts/check-links.mjs'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /^OK/);
});

test('vercel.json keeps cleanUrls and security headers', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(cfg.cleanUrls, true);
  const globalHeaders = (cfg.headers || []).find(h => h.source === '/(.*)');
  assert.ok(globalHeaders, 'global security headers entry exists');
  const keys = globalHeaders.headers.map(h => h.key);
  for (const key of ['Content-Security-Policy', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    assert.ok(keys.includes(key), `${key} header is set`);
  }
});
