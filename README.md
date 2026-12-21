# Top Appliances Repair — WordPress site

New WordPress site for Top Appliances Repair (Houston, TX). Replaces https://topappliancesrepairtx.com.

- Block theme: `wp-content/themes/top-appliance` (theme.json tokens, templates, template parts, one pattern per Home section)
- Core plugin: `wp-content/plugins/top-appliance-core` (CPTs, Business Info settings, JSON-LD, dynamic blocks)
- Plugins installed by wp-cli: Rank Math SEO, Fluent Forms, FluentSMTP. Nothing else.
- Docs: `docs/brand.md` (palette + where it came from), `docs/url-inventory.csv` (current URLs → new URLs), `docs/seo-checklist.md`

## Requirements

Docker Desktop, Node 18.20+ (for asset builds and checks), git.

## First run

```bash
cp .env.example .env          # then change the passwords
docker compose up -d          # WordPress :8080, MariaDB, Mailpit :8027
npm install && npm run build  # compile theme CSS/JS from src/ to assets/
bin/setup.sh                  # install WP, plugins, configure, seed content
```

- Site: http://localhost:8080 — admin at `/wp-admin` (user/password in `.env`)
- Mailpit (catches every email the site sends): http://localhost:8027

`bin/setup.sh` is idempotent. `bin/setup.sh --no-seed` configures without creating content.
Set `BLOG_PUBLIC=0` in `.env` on staging so re-running setup keeps the site noindexed.

Service pages: finished content lives in `seed/services/<slug>.html` (block markup: problems, signs/checks,
article) and `seed/services/<slug>.json` (title, Rank Math title/description/keyword, H1, subtitle, FAQs,
brands, costs). `bin/seed.php` uses them when present; other services keep provisional text.

Brand × appliance pages (`/brands/{brand}/{appliance}/`) use the same two-file pattern in
`seed/brand-appliances/<brand>-<appliance>.html` + `.json`, with `brand` and `service` naming the two slugs
the permalink is built from. They are a `brand_appliance` CPT with no archive of its own — the brand page is
the hub — and the brand page links down to whatever files exist, so the links always run both ways. A pairing
with no file (for example `/brands/bosch/washer-repair/`) is a clean 404 rather than a thin page.

## Day to day

| Task | Command |
|---|---|
| Start | `docker compose up -d` |
| Stop (keeps data) | `docker compose stop` |
| Stop and remove containers (keeps data volumes) | `docker compose down` |
| Wipe everything (DB + WP core volumes) | `docker compose down -v` |
| wp-cli | `bin/wp <command>` e.g. `bin/wp plugin list` |
| Watch assets | `npm run dev` |
| Build assets (minified) | `npm run build` |
| Screenshots 390px/1440px | `npm run shots` → `docs/screenshots/` |
| Lighthouse mobile + desktop | `npm run lighthouse` → `lighthouse/` (Node 20+; uses Playwright's Chrome for Testing) |
| Validate JSON-LD | `npm run jsonld` |

First time only for the checks: `npx playwright install chromium`.

Other helpers: `scripts/placeholders.py` regenerates the brand image blocks used until real photos arrive (Pillow),
`scripts/brand-logos.py` normalises brand logos to uniform 200×80 WebP canvases,
`scripts/font-subset.sh` rebuilds the self-hosted Archivo subset (fonttools).

## Export

```bash
bin/export.sh                                      # DB + uploads → backups/
bin/export.sh --url https://topappliancesrepairtx.com   # same, with URLs rewritten for production
```

## Import / restore

```bash
bin/import.sh backups/db-XXXX.sql.gz backups/uploads-XXXX.tar.gz
bin/import.sh backups/db-XXXX.sql.gz --from-url https://staging.example.com
```

## Migrating to production

1. Build assets: `npm run build` (the compiled `assets/` folder is committed, so the server does not need Node).
2. On the server: WordPress 6.8+ (tested on 7.1), PHP 8.3, MariaDB/MySQL.
3. Upload `wp-content/themes/top-appliance` and `wp-content/plugins/top-appliance-core`.
4. `bin/export.sh --url https://<production-domain>` and import the SQL + uploads on the server
   (`wp db import`, untar into `wp-content/`).
5. Install/activate Rank Math, Fluent Forms, FluentSMTP. In FluentSMTP, replace the Mailpit connection
   with the real SMTP/API provider.
6. Send long cache headers for `/wp-content/themes/top-appliance/assets/*` and `/wp-content/uploads/*`
   (see `docker/apache-cache.conf`).
7. Settings → Permalinks → Save (flushes rewrites). Check Settings → Reading → "Search engine visibility" is **off**.
8. Add the 301 redirects listed in `docs/url-inventory.csv` (`action = 301`) in Rank Math → Redirections.
9. Fill **Business Info** (Settings → Business Info): Google reviews URL/embed, verified geo coordinates.
10. Submit `https://<domain>/sitemap_index.xml` in Google Search Console.

## Where business data lives

Phone, address, hours, email, socials and ZIP codes are **never hardcoded**. Edit them in
**wp-admin → Settings → Business Info**. They feed the header, footer, CTAs, mobile call bar,
the ZIP checker and the JSON-LD schema. In the block editor, core blocks read them through the
`top/business` block-bindings source.

## Project layout

```
docker-compose.yml   .env.example   package.json   scripts/ (esbuild, screenshots, lighthouse, json-ld check)
bin/                 setup.sh, configure.php, seed.php, export.sh, import.sh, wp
seed/                photos, services/, brand-appliances/, posts/, *.json consumed by seed.php
docs/                brand.md, url-inventory.csv, seo-checklist.md, seo/ (keywords + backlinks per month), cliente/, screenshots/, research/
wp-content/themes/top-appliance/     theme.json, templates/, parts/, patterns/, src/ → assets/
wp-content/plugins/top-appliance-core/  CPTs, settings, schema, blocks/
```
# topappliancesrepairtx
