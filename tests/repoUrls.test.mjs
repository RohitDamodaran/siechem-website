import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { normalizeDatasheetUrls, LEGACY_REPO_URL } = require('../api/_lib/repoUrls.js');
const NEW_REPO = 'RohitDamodaran/siechem-website';
const NEW_URL = `https://github.com/${NEW_REPO}/`;

test('rewrites legacy owner URLs to the current repo without mutating input', () => {
  const legacyUrl = LEGACY_REPO_URL + 'releases/download/catalogues-v1/aero-44.pdf';
  const data = { name: 'Aero 44', datasheets: [{ url: legacyUrl, label: 'AERO 44.pdf' }] };
  const out = normalizeDatasheetUrls(data, NEW_REPO);
  assert.equal(out.datasheets[0].url, NEW_URL + 'releases/download/catalogues-v1/aero-44.pdf');
  assert.equal(out.datasheets[0].label, 'AERO 44.pdf');
  assert.equal(data.datasheets[0].url, legacyUrl);
});

test('leaves unrelated URLs and families without datasheets untouched', () => {
  assert.equal(normalizeDatasheetUrls(null, NEW_REPO), null);
  const noSheets = { summary: 'hello' };
  assert.deepEqual(normalizeDatasheetUrls(noSheets, NEW_REPO), noSheets);
  const other = { datasheets: [{ url: 'https://example.com/a.pdf' }] };
  assert.equal(normalizeDatasheetUrls(other, NEW_REPO).datasheets[0].url, 'https://example.com/a.pdf');
});

test('published families.json has no legacy owner URLs', () => {
  const families = JSON.parse(fs.readFileSync(path.join(ROOT, 'catalog/data/families.json'), 'utf8')).families;
  const urls = families.flatMap(f => (f.datasheets || []).map(d => d.url));
  assert.ok(urls.length > 0);
  assert.equal(urls.filter(u => u.includes('nareshh3105')).length, 0);
  assert.equal(urls.filter(u => u.startsWith(NEW_URL)).length, urls.length);
});
