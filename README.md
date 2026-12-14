# MHT — Storefront

Public frontend for the **Moroccan Hardware Price Tracker**: a live
price-comparison site for computer hardware in Morocco. Static HTML/CSS/JS
deployed on **Cloudflare Pages**, with Pages Functions proxying the public
catalog API.

Live site: <https://mht-7ac.pages.dev>

## Stack

- Plain HTML/CSS/vanilla JS — no build step
- Cloudflare Pages Functions (`functions/`) — server-side proxy to the
  backend API, edge caching for public catalog GETs
- Talks to the backend only through same-origin `/api/v1/*` calls

## Layout

| Path | Purpose |
|---|---|
| `index.html`, `category.html`, `search.html`, `stores.html`, `builder.html` | Storefront pages |
| `app.js`, `category.js`, `search.js`, `stores.js`, `builder.js`, `common.js`, `nav.js`, `seo.js`, `categories.js`, `cookies.js`, `ads.js` | Page logic |
| `functions/` | Pages Functions — `/api/*` proxy + allow-list (`_backend.js`) |
| `images/` | Brand assets, product/category art, retailer logos |
| `dev_proxy.py` | Local dev server: statics + `/api` proxy to `localhost:8000` |
| `.design_ref/` | Design mockups the storefront was built from |

## Local development

The frontend expects a backend API at `/api/v1`. Either:

- run `python dev_proxy.py` in this folder (proxies `/api/*` to a local
  backend on `:8000`), or
- point the Pages Function upstream at your backend and use `wrangler pages dev`.

## Deploy

Cloudflare Pages → Connect to Git → this repository. Root directory `/`,
build output `/`, no build command (Framework preset: None). See the
backend repo's `docs/DEPLOYMENT.md` for the full setup.
