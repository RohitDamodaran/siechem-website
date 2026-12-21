# Editing Site Content

The catalogue (product families, cable types, spec tables, images) is edited in the **admin panel**, not by hand-editing files. Everything else — plain page copy, nav, footer, certs, etc. — lives in the `.html` files.

> **Do not hand-edit `catalog/data/*.json`.** Those files are generated. The admin panel saves your edits to Supabase as drafts, and pressing **Publish Changes** regenerates the JSON, commits it to `main` and triggers a Vercel rebuild. A manual JSON edit is overwritten by the next Publish.

---

## 1. Editing catalogue content (families, cable types, spec tables)

1. Go to `/admin` and log in with the admin password.
2. Pick a product family, then edit its cable types: spec table rows/columns, images, text, colour codes.
3. Changes autosave as **drafts** to Supabase and appear in the audit log. They are not public yet.
4. Click **Publish Changes**. The site updates after about 1–2 minutes.
   - Publish regenerates `catalog/data/families.json` and `catalog/data/products/<family-id>.json`.
   - It commits to `main` as `Admin publish: N families, M series` and Vercel deploys it.

Deleting a series or image is tracked too — the family still shows as having unpublished changes until you publish.

## 2. Editing page copy (about, contact, home, nav, footer…)

Company, products, resources and tech-support pages are plain `.html` files. Edit the text directly in the file, but note:

- **Nav and footer markup is repeated on every page.** A menu or footer change has to be made in every page, not in one shared file.
- **Links use clean, extensionless URLs** (`/company/about`, not `/company/about.html`). `cleanUrls` is enabled in `vercel.json`; `.html` URLs redirect to the clean form.
- Product/catalogue templates are filled from JSON by query string: `product-family.html?f=<id>`, `product-variant.html?…`, `catalogues/catalogue-view.html?f=<id>`. Leave their query-driven markup alone unless you know the data shape.

## 3. Making an edit live

1. `git pull` first — the client's Publish commits to `main` often.
2. Make the change (admin Publish, or edit the HTML file).
3. For code/HTML edits: `git add <specific files>` (avoid `git add .`), commit, then `git push origin main`. Vercel deploys automatically — do **not** run `vercel --prod`.
4. If you added or removed a page, run `node scripts/gen-sitemap.mjs` and commit the regenerated `sitemap.xml`.
5. Run `node scripts/check-links.mjs` before pushing to catch broken internal links.

## 4. Checking the site locally

```bash
node scripts/serve.mjs
# open http://localhost:8321/
```

Open pages through this server, not by double-clicking the `.html` file — pages load `/theme.css` and assets from the site root, and the server mirrors Vercel's extensionless URLs. Do not open `admin/admin-*.html` by double-click either.

The `api/` functions and admin panel need `npx vercel dev` with the environment variables in a local `.env` file (gitignored). Be careful: with real credentials, local admin edits change the live database and local Publish commits to `main`.

## 5. If you really must edit the catalogue JSON manually

Only as a last resort. The database is the source of truth for catalogue data, so after hand-editing `catalog/data/*.json` you must sync it into Supabase **before** anyone presses Publish:

- `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/import-to-supabase.mjs` pushes the JSON into the database.
- **Warning:** that script overwrites database content from the JSON files. Never run it unless the JSON is the version you want to keep.

Ask the project owner for credentials through a password manager, never in chat. Never commit passwords, keys or tokens.
