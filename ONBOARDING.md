# Siechem Website: Developer Onboarding

Read this first. It explains what the site is, how it works, how to run it and what can go wrong. Facts checked on 22 Dec 2026.

---

## 1. What this is

The corporate website of **Siechem Technologies Pvt. Ltd.**, a specialty wire and cable manufacturer. It has:

- Public pages: company, products, certifications, customers, resources, engineering tools, contact
- A product catalogue: **28 families, about 1,200 cable variants** (the count grows as the client edits)
- A catalogue PDF flipbook viewer
- Quote / enquiry forms that send emails
- An **admin panel** where client staff edit the catalogue and publish it

Live: `https://www.siechem.in` (canonical host, `www`). `https://siechem-website.vercel.app` also serves the same Vercel project.
Repo: `https://github.com/RohitDamodaran/siechem-website` (**public**, so never commit secrets)

## 2. Tech stack

| Area | Used |
|---|---|
| Front end | Plain HTML, CSS, vanilla JavaScript. **No framework.** |
| Styling | `theme.css` (site-wide, CSS variables) plus `<style>` blocks inside pages |
| URLs | Clean, extensionless URLs (`cleanUrls: true` in `vercel.json`); `.html` URLs 308-redirect to the clean form |
| Server code | Vercel serverless functions (Node 24, CommonJS) in `api/` |
| Database | Supabase (Postgres) |
| Image storage | Supabase Storage, bucket `product-images` |
| Publishing | GitHub REST API (Git Data API) |
| Email | SMTP through `nodemailer`; the Contact page form uses Web3Forms (client-side) |
| PDF viewer | `pdf.js` and a patched `page-flip` |
| Security | CSP + security headers in `vercel.json` (mirrored in `scripts/serve.mjs` for local preview) |
| Hosting | Vercel |
| Build | `scripts/minify.mjs` (copy and minify into `dist/`) |
| Checks | `node scripts/check-links.mjs`, `npm test` (`node --test`), GitHub Actions CI and scheduled uptime check |

`SiechemApp.jsx`, `tweaks-panel.jsx` and `components/` are leftovers from early design work. The build excludes them.

## 3. Architecture

```
Visitor ──► Vercel CDN ──► static HTML/CSS/JS + catalog/data/*.json
                 │
Forms / Admin ──► api/*.js (serverless)
                    ├──► Supabase        drafts, audit log, product images
                    ├──► GitHub          Publish commits the JSON
                    ├──► Deploy hook     Vercel rebuilds
                    └──► SMTP mailbox    quote emails
```

**The key idea:** public pages never query the database. They load static JSON. The database holds the staff's working copy (drafts). **Publish** turns the drafts into JSON, commits it and rebuilds the site.

The Contact page form posts directly to Web3Forms (`api.web3forms.com`). The product/spec pages' quote forms post to `/api/quote`.

## 4. Folder map

```
siechem-redesign.html   Home page (served at "/" by a rewrite in vercel.json)
company/                18 pages: about, key persons, policies, careers, contact…
products/               11 pages: segments, family, variant, configurators, spec pages
resources/              14 pages: 5S, awards, REACH, RoHS…
tech-support/           27 pages: calculators and reference tables
catalogues/             catalogue-view.html (flipbook)
admin/                  admin-login.html, admin.html, admin-family.html (noindex)
api/                    serverless functions
api/_lib/               adminAuth (signed tokens), supabaseAdmin, quoteGuard, repoUrls
catalog/data/           families.json + products/<family-id>.json  (GENERATED)
                        search-index.json (used by homepage search), filters.json
assets/                 logos, images, admin.js, vendor libraries, policy PDFs, og-home.jpg
video/                  hero video (desktop and mobile files)
scripts/                minify.mjs, gen-sitemap.mjs, serve.mjs, check-links.mjs,
                        check-uptime.mjs and one-off maintenance scripts
tests/                  node:test suite (npm test)
.github/workflows/      ci.yml (checks on push/PR), uptime.yml (every 30 min)
theme.css, nav-mobile.js, animations.js    shared by the pages
vercel.json             build settings, cleanUrls, redirects, rewrites, headers (CSP)
```

Many pages repeat the same header and footer markup. **A menu or footer change must be made in every page**, not in one place.

## 5. Workflows

### 5.1 A visitor browses
Page loads from the CDN, then fetches `catalog/data/...json` and renders the tables. `products/product-family.html`, `product-variant.html` and `catalogues/catalogue-view.html` are templates filled from the URL (for example `?f=aero-55`). Links are extensionless (`/company/about`, not `/company/about.html`).

### 5.2 Staff edit and publish
1. Log in at `/admin` with the admin password. The server returns an HMAC-signed token valid for 12 hours.
2. Choose a family, then edit types: spec table, images, text, colour codes.
3. Changes autosave to Supabase as **drafts** and are recorded in `admin_audit_log`. Nothing is public yet.
4. Click **Publish Changes**. `api/admin-publish.js` reads Supabase, regenerates the JSON, commits it to `main` in one commit ("Admin publish: N families, M series") and calls the deploy hook. Legacy PDF owner URLs are normalised to the current repo during this step (`api/_lib/repoUrls.js`).
5. The site updates in about 1 to 2 minutes.

### 5.3 A visitor asks for a quote
- **Product/spec pages** post to `/api/quote`, which trims/clips fields, validates name + email, applies a honeypot (`hp_website`) and an in-memory rate limit (5 submissions per IP per 10 minutes, per serverless instance), then sends two emails: the enquiry to sales and an acknowledgement to the customer. **Nothing is stored** — the emails are the only record. Errors shown to the visitor are generic; details are logged server-side.
- **Contact page** submits to Web3Forms (external service) with its own hidden bot field and access key in the page.

### 5.4 A developer changes code
`git pull`, edit, run the checks locally, commit, `git push origin main`. Vercel deploys automatically.
- CI (`.github/workflows/ci.yml`) runs syntax checks, `node scripts/check-links.mjs` and `npm test` on every push/PR.
- A scheduled workflow (`.github/workflows/uptime.yml`) runs `node scripts/check-uptime.mjs https://www.siechem.in` every 30 minutes; a failure emails the repo owner. GitHub disables schedules after 60 days without repo activity.

## 6. API reference

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/admin-login` | POST | password | Returns a session token |
| `/api/admin-families` | GET | token | Dashboard list and unpublished changes |
| `/api/admin-series` | GET/POST/PUT/DELETE | token | Read and edit cable types |
| `/api/admin-image` | POST/DELETE | token | Upload or remove product images |
| `/api/admin-family-colors` | PUT | token | Colour-code table |
| `/api/admin-publish` | POST | token | Publish drafts |
| `/api/quote` | POST | public | Quote emails (validated, honeypot, rate-limited) |
| `/api/catalogue-pdf` | GET | public | Serves a catalogue PDF inline |

Admin endpoints log upstream errors server-side and return friendly messages to the admin UI.

**Database tables:** `admin_families`, `admin_series`, `admin_audit_log`, `admin_publish_log`. There is no `quote_submissions` table (submissions are not stored).

## 7. Run it locally

```bash
git clone https://github.com/RohitDamodaran/siechem-website.git
cd siechem-website
node scripts/serve.mjs
```
Open `http://localhost:8321/`. Use a server, not a double-click on the file, because pages load `/theme.css` and JSON by site-root paths. The site uses extensionless URLs (`cleanUrls` in `vercel.json`) and sends the same security headers as production; `scripts/serve.mjs` mirrors both locally, whereas plain `python -m http.server` would 404 on internal links.

Checks (no `npm install` needed):

```bash
node scripts/check-links.mjs   # internal links, assets and sitemap
npm test                       # node:test suite
```

This covers the public pages. The admin panel and `/api/*` functions need the runtime dependencies and API:
```bash
npm install
npx vercel dev
```
with the environment variables in a local `.env` file (gitignored). Ask the project owner for them, through a password manager and not chat. **Careful:** with real credentials, local admin edits change the live database, and local Publish commits to `main`.

Check the production build with `node scripts/minify.mjs`.

Live smoke check: `node scripts/check-uptime.mjs` (or pass an origin).

## 8. Environment variables (set in Vercel)

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `VERCEL_DEPLOY_HOOK_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SALES_EMAIL` (optional), `GITHUB_REPO` (optional; defaults to `RohitDamodaran/siechem-website`).

`SUPABASE_SERVICE_ROLE_KEY` bypasses database security: server side only. Changes to variables need a redeploy. `GMAIL_USER`/`GMAIL_PASS` are an old fallback.

## 9. Rules that prevent damage

1. **`git pull` before every edit.** The client's Publish commits to `main` often, and some staff upload files through the GitHub website.
2. **Never hand-edit `catalog/data/*.json`.** The next Publish overwrites it.
3. **Do not run `scripts/import-to-supabase.mjs`** unless you mean to overwrite database content from the JSON files.
4. **Treat one-off scripts in `scripts/` as one-off tools.** The maintained ones are `minify.mjs`, `gen-sitemap.mjs`, `serve.mjs`, `check-links.mjs` and `check-uptime.mjs`. Read any other script before running it; it may rewrite many pages.
5. **Do not replace `assets/vendor/page-flip.browser.js`** with the npm copy. It is patched for sharp rendering.
6. **`.gitignore` ignores `*.txt` and `*.json`** apart from named exceptions, so new ones are silently skipped.
7. **Avoid `git add .`** Add files by name: every file in a deployed folder is public.
8. **Keep the same Supabase project.** Image URLs are stored in the JSON and point at it.
9. **Keep URLs clean.** Internal links are extensionless; `.html` URLs post-redirect to the clean form, so use the clean form in new pages.
10. **Keep the CSP allowlist in sync.** If a page starts using a new external origin, add it to `Content-Security-Policy` in both `vercel.json` and `scripts/serve.mjs` (and to `img-src`/`script-src`/`frame-src`/`connect-src` as appropriate).
11. Never commit passwords, keys or tokens.

`EDITING-GUIDE.md` describes content editing (admin-first workflow, with the DB sync caveat for manual JSON edits).

## 10. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Admin shows "Failed to load" or some product images vanish | Supabase free project paused after about a week idle. Supabase dashboard → Restore. Can take minutes to hours. |
| Admin now shows "Could not load the catalogue right now…" | Friendly wrapper for a Supabase/query failure — check the Vercel function logs for the real error (e.g. paused Supabase, missing env var). |
| Publish: `401 Bad credentials` | `GITHUB_TOKEN` expired. Create a new one (this repo, Contents read/write), update Vercel, redeploy. |
| Publish: `403 Resource not accessible` | The token lacks access to this repo. |
| Publish succeeds, site unchanged | Check the Vercel Deployments tab and `VERCEL_DEPLOY_HOOK_URL`; hard refresh. |
| Publish fails after a repo move | Set `GITHUB_REPO` in Vercel (or edit its default in `api/admin-publish.js`). |
| Quote emails not arriving | Mailbox password changed, or wrong SMTP port (465 or 587). |
| Internal links 404 locally | You are using a server that doesn't map extensionless URLs. Use `node scripts/serve.mjs`. |
| Something blocked after a CSP change | Check the browser console for the blocked origin and add it to the CSP allowlist in `vercel.json` + `scripts/serve.mjs`. |
| Broken-link alert from `check-links.mjs` | Fix the link or upload the missing asset; re-run `node scripts/check-links.mjs`. |

## 11. Who owns what

| Service | Where |
|---|---|
| GitHub | `RohitDamodaran` (client) |
| Vercel | "Siechem" team, project `siechem-website` (Hobby plan when last checked) |
| Supabase | "Siechem's Org" (Free plan when last checked) |
| `siechem.in` | Square Brothers (registrar and DNS) |
| Email | cPanel mail server, `mail.siechem.com` |

Vercel Hobby does not allow commercial use or extra team members, so dashboard access stays with the client. You work through GitHub.

## 12. Open work

- Supply missing partner logos: Schneider Electric, Mitsubishi Electric, DRDO, Indian Railway.
- Supply the real presentation PPTX/PDF (the repo PPTX is a 2-byte placeholder; the PPT page currently says "Request Presentation") and the test-equipment-list PDF (its buttons were removed from Testing Facilities).
- Move Supabase and Vercel to paid plans; Supabase Free pauses after ~7 days idle and has no backups.
- Decommission the legacy `siechem.vercel.app` Vercel project and revoke the previous maintainer's token.
- Verify `siechem.in` in Google Search Console and submit `/sitemap.xml`; decide the long-term redirect for `siechem.com` and add redirects for old high-traffic URLs.
- Give the quote form a dedicated mailbox; add an external uptime monitor; optionally add Turnstile + a Supabase `quote_submissions` table; optionally move catalogue PDFs off GitHub Releases.
- Optional DB cleanup: old-owner PDF URLs still stored in Supabase `admin_families.data` (Publish normalises the published output).

Done in Dec 2026: domain references moved to `www.siechem.in`, clean URLs enabled, catalogue PDF links repointed to the current repo owner, OG/Twitter metadata + Organization JSON-LD on all public pages, security headers/CSP, sanitised admin errors, quote-form guard, link checker, tests, CI and uptime workflows.

## 13. Your first day

1. Get added as a collaborator on the GitHub repo.
2. Clone it and run `node scripts/serve.mjs`; open `http://localhost:8321/`.
3. Click through the home page, one product family, a catalogue and a calculator.
4. Run `node scripts/check-links.mjs` and `npm test`.
5. Read `api/admin-publish.js`, `api/quote.js`, `api/_lib/adminAuth.js` and `api/_lib/quoteGuard.js`.
6. Skim `HANDOVER.md` for more detail on accounts.
7. Make a small change on a branch and have it reviewed before it reaches `main`.
