# Siechem Website — Pending Changes & Open Items

For the team working on the Siechem website. This file lists **what is currently uncommitted in the working tree**, **what is still open from the handover**, and **what to do next**, checked against the actual files on 21 Dec 2026.

> Branch: `main` · Latest commit: `2df078f` — "Admin spec table: drag rows by handle, controls on the left; add onboarding guide"
> This `.md` file is documentation only and is skipped by `scripts/minify.mjs`, so it never reaches the live site.

---

## 1. Pending changes in the working tree (not yet committed)

### 1.1 Homepage mobile fix — `siechem-redesign.html` (modified)
Part of the completed responsive audit at 375 / 768 / 1440 px (task T-001). Only the `max-width: 640px` rules changed:

| Selector | Before | After |
|---|---|---|
| `.caps-stats-card` | `padding: 40px;` | `padding: 16px;` |
| last stat item | `.caps-stat-item:nth-last-child(2) { border-bottom: none; }` | `.caps-stat-item:last-child { grid-column: 1 / -1; border-right: none; }` |

**Why:** the capabilities stats card was cramped at 375 px. The card keeps a 2-column grid, and the last stat now spans the full row.
**Tested:** no horizontal overflow at 375 / 768 / 1440 px; stats card is 2 columns at mobile and unchanged at tablet/desktop.

### 1.2 `.vercelignore` (modified)
Added `.claude/` so internal task/state files are not uploaded to Vercel.

Current contents:
```
catalogue-pdfs/
catalog/tools/
catalog/data/search-index.json
catalog/data/review-flags.json
.claude/
```

### 1.3 Six Key Persons design drafts — `company/key-persons-design-1.html` … `-6.html` (untracked)
Design explorations for the Key Persons page. The live page is still `company/key-persons.html`; one variant needs to be picked and merged.

| File | Title |
|---|---|
| `company/key-persons-design-1.html` | Design 1: Executive Spotlight & Department Tabs |
| `company/key-persons-design-2.html` | Design 2: Editorial Portrait Cards |
| `company/key-persons-design-3.html` | Design 3: Organizational Pillars & Hierarchy |
| `company/key-persons-design-4.html` | Design 4: Interactive Spotlight & Roster |
| `company/key-persons-design-5.html` | Design 5: Swiss Industrial Index |
| `company/key-persons-design-6.html` | Design 6: 3D Horizontal Scroll Deck |

### 1.4 Admin page preview — `admin/admin-family-preview.html` (untracked)
A static mock-up titled "Admin Preview: Automotive Primary Cables" (approx. 216 lines). Not wired into the admin flow.

### 1.5 Domain references updated to `www.siechem.in` (modified — 21 Dec 2026)
All public-facing domain references were switched from the legacy `https://siechem.vercel.app` to `https://www.siechem.in`:

- **Canonical and `og:url` tags**: the 12 pages that pointed at `siechem.vercel.app` were updated; `og:url` on 11 pages updated; a canonical tag was **added to 59 pages** that had none. All 71 public pages in the sitemap now carry a self-referencing canonical on `https://www.siechem.in`.
- `robots.txt`: Sitemap line → `https://www.siechem.in/sitemap.xml`.
- `scripts/gen-sitemap.mjs`: `ORIGIN` → `https://www.siechem.in`; also skips WIP drafts (`company/key-persons-design-*.html`) and `fgreview.html` so they never enter the sitemap.
- `sitemap.xml`: regenerated — 69 URLs, all on `www.siechem.in`.
- `api/quote.js`: "Submitted via www.siechem.in" and the footer link in the customer email updated.
- `catalogue-view.html` deliberately has no canonical (query-param template, excluded from the sitemap).

**Still to do for the cutover (deploy-side):** commit + push so Vercel rebuilds; confirm `siechem.in` / `www.siechem.in` show *Valid Configuration* + certificate in Vercel → Domains; verify the domain in Google Search Console and submit `/sitemap.xml`; add redirects for high-traffic URLs from the old `siechem.com` site.

**Note on `fgreview.html`:** this untracked file in the repo root is a saved copy of FortiGuard's "Web Filter Classification Rating Request" page (not part of the site), and `company/key-persons-design-*.html` are WIP drafts. Do not commit them; `node scripts/minify.mjs` copies everything not in its `EXCLUDE` list into `dist/`, so anything committed and pushed is served publicly.

### ⚠️ Caution with the untracked files
- The drafts sit in **deployed folders** (`company/`, `admin/`). Every file in a deployed folder is public after the next push to `main`.
- **Avoid `git add .`** — add files by name. Only commit the design file and preview once the team has chosen what to keep, and add the rest to `.vercelignore` or delete them.
- `admin/admin-family-preview.html` is currently **not** in `.vercelignore`, so pushing it as-is makes it publicly reachable (the static page itself has no secret data, but it is still visible).

---

## 2. Still-open items (verified against current files)

Ordered roughly by priority.

### 2.1 Domain / SEO cutover to `siechem.in` — **code done (21 Dec 2026), awaiting deploy**
Verified live: `https://siechem.in` returns `308` → `https://www.siechem.in/`, and `www.siechem.in` returns `200` with a valid Let's Encrypt certificate (no chain errors). So `https://www.siechem.in` is the canonical host.

**Done in the working tree** (see §1.5): canonical/`og:url` tags updated and missing ones added across all public pages; `robots.txt`, `scripts/gen-sitemap.mjs`, `sitemap.xml` and `api/quote.js` updated. No `siechem.vercel.app` references remain in site code.

**Remaining (deploy-side / manual)**
1. Commit and push to `main`; confirm the Vercel deploy succeeds.
2. Confirm `siechem.in` and `www.siechem.in` show *Valid Configuration* + certificate in Vercel → Domains.
3. Verify the domain in Google Search Console and submit `/sitemap.xml`.
4. Collect high-traffic URLs from the old `siechem.com` site and add redirects in `vercel.json` for any that would 404.

### 2.2 30 catalogue PDF links point at the old GitHub owner — **fixed (21 Dec 2026)**
All 30 `datasheets[].url` entries in `catalog/data/families.json` now use the current repo owner:
`https://github.com/RohitDamodaran/siechem-website/releases/download/catalogues-v1/<file>.pdf` (all 30 verified HTTP 200).

Because `families.json` is regenerated from Supabase's `admin_families.data` column, `api/admin-publish.js` now also rewrites the legacy `nareshh3105` prefix to the current `REPO` on every publish — so the old owner cannot come back through Publish.

**Optional follow-up:** the `data` JSON stored in Supabase still contains the old owner URLs. Publishing normalises them in the output, so the site is fine, but updating the DB rows directly would keep the admin database consistent. Longer term, moving the PDFs to Supabase Storage or another host would remove the dependency on GitHub Releases.

### 2.3 Legacy Vercel project decommission — **high priority, unblocked once 2.1 is deployed**
The original project at `siechem.vercel.app` (previous maintainer's personal account) still exists as a rollback. The code no longer references it, but **keep it until the new canonical setup is deployed and verified**. Once stable: delete the project and its deploy hook, revoke the previous maintainer's personal GitHub token, and rotate any credentials shared outside a password manager.

### 2.9 Certificate error on some college / corporate networks (Fortinet) — client-side, not a site bug
Symptom: Chrome shows **"An application is stopping Chrome from safely connecting to this site — 'Fortinet' wasn't installed properly on your computer or network"** with `NET::ERR_CERT_AUTHORITY_INVALID`.

Cause: a FortiGate firewall on the user's network is intercepting HTTPS (SSL inspection / web-filter block page) and presenting its Fortinet certificate, which Chrome does not trust. The website's own certificate is valid (Let's Encrypt, verified on 21 Dec 2026) and nothing in the site code can override a network MITM.

What to do:
- Confirm the site loads on mobile data or another network.
- Ask the network/college IT team to allow `siechem.in` / `www.siechem.in` or install the Fortinet root CA on managed machines.
- If FortiGuard has miscategorised the domain, submit a rating request at `https://www.fortiguard.com/webfilter` (the saved `fgreview.html` in the repo root is that FortiGuard page — scratch only, do not commit).

### 2.4 Plan upgrades (account-level — manual, not code)
- **Supabase Free** pauses after ~7 days idle and has **no automatic backups**. It caused an admin outage on 1 Oct 2026 (symptom: "Failed to load" / Cloudflare `521`, and images for `aero-44`, `aero-55`, `automotive` disappear). Upgrade to **Pro**; stopgap is opening `/admin` at least weekly.
- **Vercel Hobby** is non-commercial only, and **team invitations require Pro** — no outside maintainer can be added. Env vars, deploy hooks and logs can only be managed from the client's Siechem account. Code collaboration continues via GitHub.

### 2.5 Missing partner logos — blocked on client
Handover says four logos were never supplied: **Schneider Electric, Mitsubishi Electric, DRDO, Indian Railway**.
Checked: all 76 logo images referenced in `company/customers.html` exist on disk (no broken image links). DRDO and Schneider appear only as text pills among 42 client names; Mitsubishi is not shown. Waiting on the client to provide the files.

### 2.6 Quote form should use a dedicated mailbox
`api/quote.js` sends via SMTP on `mail.siechem.com` using a shared mailbox. If that mailbox's password changes, the form silently stops sending. Suggested: create a dedicated mailbox such as `website@siechem.com` and set `SALES_EMAIL` to the sales inbox. Quote submissions are **not stored anywhere** — the two emails are the only record.

### 2.7 Decide the future of `siechem.com`
The old site is still served by the previous cPanel web host (DNS on Cloudflare). Decide whether it should redirect to `siechem.in` or remain separate. Keep the old host running for a few weeks as rollback while the new domain settles.

### 2.8 Code-health / maintenance items
- **No automated tests.** `package.json` has no test script and there are no test files. Verification is manual: load site → log into `/admin` → Publish a small change → submit a test quote → open a catalogue PDF → open a product page with images.
- **Admin errors shown raw.** `api/admin-families.js` lines 17 and 29 return `famErr.message` / `cntErr.message` directly, so an upstream failure can show a full HTML error page in the admin UI. Wrap it in a friendly message.
- **Two oversized certificate logos.** `assets/partners/cer-5.png` (~202 KB) and `assets/partners/cer-18.png` (~207 KB) display at 44 px and delay the `load` event, especially on mobile. Resize them.
- **Hardcoded repo path.** `const REPO = 'RohitDamodaran/siechem-website'` at `api/admin-publish.js` line 13. Moving the repo breaks Publish; consider an env var.
- **Repo is public.** Source, history and handover docs are world-readable. No secrets committed, but making it private is advisable (then confirm Vercel's GitHub integration still has access).
- **Catalogue PDFs are only on GitHub Releases.** `catalogue-pdfs/` (~1.9 GB) is gitignored and exceeds GitHub's file-size limit — keep a separate backup.
- **`.gitignore` blanket-ignores `*.txt` and `*.json`** (with named exceptions). A new file of either type is silently skipped unless an exception is added — `git add` gives no warning.
- **`EDITING-GUIDE.md` is partly outdated.** It still suggests editing JSON by hand and deploying with `vercel --prod`. Follow `ONBOARDING.md` instead.
- **Patched vendored file.** `assets/vendor/page-flip.browser.js` is hand-patched for high-DPI flipbook rendering. Do not overwrite it with the `node_modules` copy.

---

## 3. Rules to avoid damage (from `ONBOARDING.md`)

1. `git pull` before every edit — the client's Publish commits to `main` frequently.
2. Never hand-edit `catalog/data/*.json` — the next Publish overwrites it.
3. Do not run `scripts/import-to-supabase.mjs` unless you intend to overwrite the database from the JSON files.
4. Treat other scripts in `scripts/` as one-off tools (except `minify.mjs` and `gen-sitemap.mjs`).
5. Do not replace `assets/vendor/page-flip.browser.js`.
6. Avoid `git add .` — add files by name, or drafts go live.
7. Keep the same Supabase project — product image URLs in the JSON point at it.
8. Never commit passwords, keys or tokens.

---

## 4. Recent completed work (already committed)

| Commit | Summary |
|---|---|
| `2df078f` | Admin spec table: drag rows by handle, controls on the left; added `ONBOARDING.md` |
| `7dd88f6` / `13a981e` / `b1f29de` | Admin publish runs: 28 families, 1201 series |
| Earlier | Admin panel, publish pipeline, quote emails, `siechem.in` DNS setup, Supabase/GitHub/Vercel transfers |

**Project at a glance:** static HTML site (no framework) on Vercel; catalogue published as JSON from Supabase drafts via admin Publish (GitHub commit + deploy hook); 28 product families, ~1,201 cable series; 78 public HTML pages; quote form only sends email (no storage).

---

## 5. Suggested order of work

1. Review and merge the homepage mobile fix + `.vercelignore` change, and commit the domain-reference fix (§1.5) so the canonical cutover goes live.
2. Pick one Key Persons design variant, decide what to do with the other drafts and the admin preview.
3. ~~Do the domain/SEO cutover (2.1)~~ — code done; finish the deploy-side checks (Search Console, `siechem.com` redirects).
4. ~~Repoint the 30 PDF links (2.2)~~ — fixed in `families.json` and normalised in `admin-publish.js`; optional: update the URLs in Supabase `admin_families.data`.
5. Ask the client to upgrade Supabase and Vercel plans (2.4) and supply the four logos (2.5).
6. Once the domain fix is live and verified, decommission the legacy project (2.3).
7. Quick code fixes: shrink `cer-5.png`/`cer-18.png`, sanitise admin error messages, env-var for `REPO`.
