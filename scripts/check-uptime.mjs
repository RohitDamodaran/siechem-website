/**
 * Uptime / smoke check against the live site.
 *
 *   node scripts/check-uptime.mjs [origin]
 *
 * Exits 1 if any check fails. Run by .github/workflows/uptime.yml on a
 * schedule; GitHub notifies the repo owner when a scheduled run fails.
 */
const ORIGIN = (process.argv[2] || process.env.SITE_ORIGIN || 'https://www.siechem.in').replace(/\/+$/, '');

function get(path, init = {}) {
  return fetch(ORIGIN + path, { redirect: 'follow', signal: AbortSignal.timeout(25000), ...init });
}

const checks = [
  ['homepage 200 + brand', async () => {
    const r = await get('/');
    const body = await r.text();
    if (r.status !== 200 || !/Siechem/i.test(body)) throw new Error(`status ${r.status}`);
  }],
  ['contact page 200', async () => {
    const r = await get('/company/contact');
    await r.text();
    if (r.status !== 200) throw new Error(`status ${r.status}`);
  }],
  ['admin login 200', async () => {
    const r = await get('/admin');
    await r.text();
    if (r.status !== 200) throw new Error(`status ${r.status}`);
  }],
  ['sitemap 200 + www host', async () => {
    const r = await get('/sitemap.xml');
    const body = await r.text();
    if (r.status !== 200 || !body.includes('<loc>https://www.siechem.in/')) throw new Error(`status ${r.status}`);
  }],
  ['families.json 200 + catalogue present', async () => {
    const r = await get('/catalog/data/families.json');
    const j = await r.json();
    if (r.status !== 200 || !Array.isArray(j.families) || j.families.length < 20) throw new Error(`status ${r.status}, families ${j.families && j.families.length}`);
  }],
  ['product data 200', async () => {
    const r = await get('/catalog/data/products/aero-44.json');
    const j = await r.json();
    if (r.status !== 200 || !Array.isArray(j.series) || !j.series.length) throw new Error(`status ${r.status}`);
  }],
  ['catalogue PDF proxy 200 + application/pdf', async () => {
    const r = await get('/api/catalogue-pdf?family=aero-44');
    const type = r.headers.get('content-type') || '';
    if (r.status !== 200 || !type.includes('application/pdf')) throw new Error(`status ${r.status}, type ${type}`);
    if (r.body) await r.body.cancel();
  }],
  ['admin API without token -> 401', async () => {
    const r = await get('/api/admin-families');
    await r.text();
    if (r.status !== 401) throw new Error(`expected 401, got ${r.status}`);
  }],
  ['quote API GET -> 405', async () => {
    const r = await get('/api/quote');
    await r.text();
    if (r.status !== 405) throw new Error(`expected 405, got ${r.status}`);
  }],
];

let failed = 0;
for (const [name, fn] of checks) {
  try {
    await fn();
    console.log('PASS ' + name);
  } catch (err) {
    failed++;
    console.error('FAIL ' + name + ' — ' + err.message);
  }
}

console.log(`${checks.length - failed}/${checks.length} checks passed (${ORIGIN})`);
if (failed) process.exit(1);
