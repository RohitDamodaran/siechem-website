# Siechem Website: Developer Onboarding

Read this first. It explains what the site is, how it works, how to run it and what can go wrong. Facts checked on 19 Dec 2026.

---

## 1. What this is

The corporate website of **Siechem Technologies Pvt. Ltd.**, a specialty wire and cable manufacturer. It has:

- Public pages: company, products, certifications, customers, resources, engineering tools, contact
- A product catalogue: **28 families, about 1,200 cable variants** (the count grows as the client edits)
- A catalogue PDF flipbook viewer
- A quote-request form that sends emails
- An **admin panel** where client staff edit the catalogue and publish it

Live: `https://www.siechem.in` and `https://siechem-website.vercel.app`
Repo: `https://github.com/RohitDamodaran/siechem-website` (**public**, so never commit secrets)

## 2. Tech stack

| Area | Used |
|---|---|
| Front end | Plain HTML, CSS, vanilla JavaScript. **No framework.** |
| Styling | `theme.css` (site-wide, CSS variables) plus `<style>` blocks inside pages |
| Server code | Vercel serverless functions (Node 24, CommonJS) in `api/` |
| Database | Supabase (Postgres) |
| Image storage | Supabase Storage, bucket `product-images` |
| Publishing | GitHub REST API (Git Data API) |
| Email | SMTP through `nodemailer` |
| PDF viewer | `pdf.js` and a patched `page-flip` |
| Hosting | Vercel |
| Build | `scripts/minify.mjs` (copy and minify into `dist/`) |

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

## 4. Folder map

```
siechem-redesign.html   Home page (served at "/" by a rewrite in vercel.json)
company/                18 pages: about, key persons, policies, careers, contact…
products/               11 pages: segments, family, variant, configurators
resources/              14 pages: 5S, awards, REACH, RoHS…
tech-support/           27 pages: calculators and reference tables
catalogues/             catalogue-view.html (flipbook)
admin/                  admin-login.html, admin.html, admin-family.html
api/                    serverless functions; api/_lib = auth and DB client
catalog/data/           families.json + products/<family-id>.json  (GENERATED)
assets/                 logos, images, admin.js, vendor libraries, policy PDFs
video/                  hero video (desktop and mobile files)
scripts/                build, sitemap and one-off maintenance scripts
theme.css, nav-mobile.js, animations.js    shared by the pages
vercel.json             build settings, redirects, rewrites, cache headers
```

Many pages repeat the same header and footer markup. **A menu or footer change must be made in every page**, not in one place.

## 5. Workflows

### 5.1 A visitor browses
Page loads from the CDN, then fetches `catalog/data/...json` and renders the tables. `products/product-family.html`, `product-variant.html` and `catalogues/catalogue-view.html` are templates filled from the URL (for example `?f=aero-55`).

### 5.2 Staff edit and publish
1. Log in at `/admin` with the admin password. The server returns an HMAC-signed token valid for 12 hours.
2. Choose a family, then edit types: spec table, images, text, colour codes.
3. Changes autosave to Supabase as **drafts** and are recorded in `admin_audit_log`. Nothing is public yet.
4. Click **Publish Changes**. `api/admin-publish.js` reads Supabase, regenerates the JSON, commits it to `main` in one commit ("Admin publish: N families, M series") and calls the deploy hook.
5. The site updates in about 1 to 2 minutes.

### 5.3 A visitor asks for a quote
The form posts to `/api/quote`, which escapes the input and sends two emails: the enquiry to sales and an acknowledgement to the customer. **Nothing is stored.** The emails are the only record.

### 5.4 A developer changes code
`git pull`, edit, preview locally, commit, `git push origin main`. Vercel deploys automatically.

## 6. API reference

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/admin-login` | POST | password | Returns a session token |
| `/api/admin-families` | GET | token | Dashboard list and unpublished changes |
| `/api/admin-series` | GET/POST/PUT/DELETE | token | Read and edit cable types |
| `/api/admin-image` | POST/DELETE | token | Upload or remove product images |
| `/api/admin-family-colors` | PUT | token | Colour-code table |
| `/api/admin-publish` | POST | token | Publish drafts |
| `/api/quote` | POST | public | Quote emails |
| `/api/catalogue-pdf` | GET | public | Serves a catalogue PDF inline |

**Database tables:** `admin_families`, `admin_series`, `admin_audit_log`, `admin_publish_log`.

## 7. Run it locally

```bash
git clone https://github.com/RohitDamodaran/siechem-website.git
cd siechem-website
node scripts/serve.mjs
```
Open `http://localhost:8321/`. Use a server, not a double-click on the file, because pages load `/theme.css` and JSON by site-root paths. The site uses extensionless URLs (`cleanUrls` in `vercel.json`); `scripts/serve.mjs` mirrors that locally, whereas plain `python -m http.server` would 404 on internal links.

This covers the public pages. The admin panel and forms need the API:
```bash
npm install
npx vercel dev
```
with the environment variables in a local `.env` file (gitignored). Ask the project owner for them, through a password manager and not chat. **Careful:** with real credentials, local admin edits change the live database, and local Publish commits to `main`.

Check the production build with `node scripts/minify.mjs`.

## 8. Environment variables (set in Vercel)

`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `VERCEL_DEPLOY_HOOK_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SALES_EMAIL` (optional).

`SUPABASE_SERVICE_ROLE_KEY` bypasses database security: server side only. Changes to variables need a redeploy. `GMAIL_USER`/`GMAIL_PASS` are an old fallback.

## 9. Rules that prevent damage

1. **`git pull` before every edit.** The client's Publish commits to `main` often, and some staff upload files through the GitHub website.
2. **Never hand-edit `catalog/data/*.json`.** The next Publish overwrites it.
3. **Do not run `scripts/import-to-supabase.mjs`** unless you mean to overwrite database content from the JSON files.
4. **Treat the other scripts in `scripts/` as one-off tools** (except `minify.mjs` and `gen-sitemap.mjs`). Read one before running it; it may rewrite many pages.
5. **Do not replace `assets/vendor/page-flip.browser.js`** with the npm copy. It is patched for sharp rendering.
6. **`.gitignore` ignores `*.txt` and `*.json`** apart from named exceptions, so new ones are silently skipped.
7. **Avoid `git add .`** Add files by name, or drafts go live: every file in a deployed folder is public.
8. **Keep the same Supabase project.** Image URLs are stored in the JSON and point at it.
9. Never commit passwords, keys or tokens.

`EDITING-GUIDE.md` is **partly outdated**: it suggests editing JSON by hand and deploying with `vercel --prod`. Follow this file instead.

## 10. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Admin shows "Failed to load", `521`, or some product images vanish | Supabase free project paused after about a week idle. Supabase dashboard → Restore. Can take minutes to hours. |
| Publish: `401 Bad credentials` | `GITHUB_TOKEN` expired. Create a new one (this repo, Contents read/write), update Vercel, redeploy. |
| Publish: `403 Resource not accessible` | The token lacks access to this repo. |
| Publish succeeds, site unchanged | Check the Vercel Deployments tab and `VERCEL_DEPLOY_HOOK_URL`; hard refresh. |
| Quote emails not arriving | Mailbox password changed, or wrong SMTP port (465 or 587). |
| Publish fails after a repo move | Update the `REPO` constant in `api/admin-publish.js`. |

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

- Change canonical and `og:url` tags, `robots.txt`, `sitemap.xml`, `scripts/gen-sitemap.mjs` and the links in `api/quote.js` from `siechem.vercel.app` to the `siechem.in` host.
- Point the 30 catalogue PDF links in `families.json` at the new repo owner (they work only through GitHub's redirect).
- Missing partner logos: Schneider Electric, Mitsubishi Electric, DRDO, Indian Railway.
- Move Supabase and Vercel to paid plans.
- There are no automated tests.

## 13. Your first day

1. Get added as a collaborator on the GitHub repo.
2. Clone it and run the local server.
3. Click through the home page, one product family, a catalogue and a calculator.
4. Read `api/admin-publish.js`, `api/quote.js` and `api/_lib/adminAuth.js`.
5. Skim `HANDOVER.md` for more detail on accounts.
6. Make a small change on a branch and have it reviewed before it reaches `main`.
