# MHT - Storefront

Public frontend for the **Moroccan Hardware Price Tracker**: a live
price-comparison site for computer hardware in Morocco. Static HTML/CSS/JS
deployed on **Cloudflare Pages**, with Pages Functions proxying the public
catalog API.

Live site: <https://mht-7ac.pages.dev>

## Stack

- Plain HTML/CSS/vanilla JS - no build step
- Cloudflare Pages Functions (`functions/`) - server-side proxy to the
  backend API, edge caching for public catalog GETs
- Talks to the backend only through same-origin `/api/v1/*` calls

## Layout

| Path | Purpose |
|---|---|
| `index.html`, `category.html`, `search.html`, `stores.html`, `builder.html` | Storefront pages |
| `app.js`, `category.js`, `search.js`, `stores.js`, `builder.js`, `common.js`, `nav.js`, `seo.js`, `categories.js`, `cookies.js`, `ads.js` | Page logic |
| `styles.css` | Single stylesheet for every page (design tokens in `:root`) |
| `functions/` | Pages Functions - `/api/*` proxy + allow-list (`_backend.js`) |
| `images/` | Brand assets, product/category art, retailer logos |
| `fonts/`, `fonts.css` | Self-hosted Geist and Bricolage Grotesque WOFF2 |
| `_headers` | Cloudflare Pages cache policy (see Asset caching below) |
| `dev_proxy.py` | Local dev server: statics + `/api` proxy to `localhost:8000` |

## Page shell

The document is a full-height column, so the footer always sits at the
bottom of the viewport instead of floating mid-screen on pages that render
little content (search with no query, empty results, legal pages):

- `body` is `display:flex; flex-direction:column; min-height:100dvh`
- `main` grows to fill the slack (`flex:1 0 auto`) and spans the full width
- `footer.foot` is pinned with `margin-top:auto` and never shrinks

When adding a page, put the content in a single `<main>` directly inside
`<body>`. `index.html` is the one exception: it uses top-level `<section>`
elements and leans on the footer's `margin-top:auto`.

## Asset caching

`_headers` marks `/*.css`, `/*.js`, `/fonts/*` and `/images/*` as
`public, max-age=31536000, immutable` for a year, while `/*.html`
revalidates. Every `<link>`/`<script>` therefore carries a `?v=NN` query:
bump it in **every** page that references the file whenever that file
changes, or returning visitors keep serving the cached copy. HTML itself
never needs a version bump.

## Local development

The frontend expects a backend API at `/api/v1`. Either:

- run `python dev_proxy.py` in this folder (proxies `/api/*` to a local
  backend on `:8000`), or
- point the Pages Function upstream at your backend and use `wrangler pages dev`.

## Proxy settings and tests

Signed-in requests and `private` / `no-store` responses are never edge-cached.
Set the Pages secret `PROXY_SHARED_SECRET` to the same value as on the
`mht-api` Worker so the backend can rate limit per visitor.

Run the proxy tests with `node --test tests/*.test.mjs`.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which deploys the
repo root straight to Cloudflare Pages with
`npx wrangler@4 pages deploy . --project-name=mht-7ac --branch=main`, using
the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.
The Cloudflare Git integration is not used. Root directory `/`, build
output `/`, no build command (Framework preset: None). See the backend
repo's `docs/DEPLOYMENT.md` for the full setup.
