import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function publicPages() {
  const pages = ['siechem-redesign.html'];
  for (const dir of ['company', 'products', 'resources', 'tech-support', 'catalogues']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir)).sort()) {
      if (f.endsWith('.html')) pages.push(`${dir}/${f}`);
    }
  }
  return pages;
}

const REQUIRED = [
  ['property="og:title"', /property=["']og:title["']/],
  ['property="og:description"', /property=["']og:description["']/],
  ['property="og:url"', /property=["']og:url["']/],
  ['property="og:type"', /property=["']og:type["']/],
  ['property="og:image"', /property=["']og:image["']/],
  ['name="twitter:card"', /name=["']twitter:card["']/],
  ['name="twitter:image"', /name=["']twitter:image["']/],
];

test('every public page has complete social metadata and Organization JSON-LD', () => {
  const pages = publicPages();
  assert.ok(pages.length >= 70, `expected >= 70 public pages, found ${pages.length}`);
  for (const page of pages) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    for (const [label, re] of REQUIRED) {
      assert.ok(re.test(html), `${page} is missing ${label}`);
    }
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ld, `${page} is missing JSON-LD`);
    const data = JSON.parse(ld[1]);
    assert.equal(data['@type'], 'Organization', `${page} JSON-LD is not Organization`);
    assert.equal(data.url, 'https://www.siechem.in/', `${page} JSON-LD url`);
  }
});
