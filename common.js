/* MHT shared UI helpers - used by index, category, search, builder and
   stores pages. */
/* Same-origin everywhere: the backend serves the frontend in local dev,
   and Cloudflare Pages Functions proxy /api/* to the backend in
   production - no cross-origin calls, no hardcoded hosting URLs. */
const API = "/api/v1";
/* Offer freshness window - widened so listings stay visible between scrapes. */
const FRESH_H = 96;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const fmtShort = (n, cur) =>
  n == null ? "\u2014" : Number(n).toLocaleString("fr-MA", { maximumFractionDigits: 0 }) + " " + (cur || "MAD");

/* ---- auth token (saved builds / price watches) ---- */
const TOKEN_KEY = "mht_token";
function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
function setToken(t) {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

async function api(path, opts = {}) {
  const headers = {};
  if (opts.body != null) headers["Content-Type"] = "application/json";
  const tok = getToken();
  if (tok) headers["Authorization"] = "Bearer " + tok;
  const r = await fetch(API + path, {
    method: opts.method || "GET",
    headers: Object.keys(headers).length ? headers : undefined,
    body: opts.body != null ? (typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body)) : undefined,
  });
  if (!r.ok) {
    const err = new Error(`${path} → ${r.status}`);
    err.status = r.status;
    err.detail = (await r.json().catch(() => null))?.error?.message || null;
    /* Expired or revoked token: forget it so the next action asks to sign in. */
    if (r.status === 401 && tok) setToken(null);
    throw err;
  }
  return r.status === 204 ? null : r.json();
}

/* Wake the API worker on page load. The first uncached call after idle
   can take ~10s (Worker cold start + Hyperdrive connect); a fire-and-
   forget ping moves that cost before the user clicks anything. /me is
   never edge-cached, so it always reaches the worker (401 is fine -
   the request itself is what warms the isolate). */
addEventListener("DOMContentLoaded", warmApi, { once: true });
if (document.readyState !== "loading") warmApi();
function warmApi() {
  fetch(API + "/me").catch(() => {});
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const AVAIL_LABEL = { in_stock: "In stock", out_of_stock: "Out of stock", pre_order: "Pre-order", backorder: "Backorder" };
const availBadge = (a) => {
  const label = AVAIL_LABEL[a] || (a ? String(a).replace(/_/g, " ") : "");
  return `<span class="avail${a === "in_stock" ? "" : " oos"}">${esc(label)}</span>`;
};
const byPrice = (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity);
const cheapest = (offers) => offers.find((o) => o.is_cheapest) || [...offers].sort(byPrice)[0];

function timeAgo(iso) {
  if (!iso) return "";
  const t = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z");
  const s = (Date.now() - t.getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/* ---------------- retailers ---------------- */
const RETAILERS = {};   // slug -> retailer record

/* Retailer payloads ship both as a bare array and as a wrapped object.
   A shape mismatch used to throw inside hydrateRetailers, which took the
   homepage retailer section down with it - normalize once, here. */
function normalizeRetailers(payload) {
  if (Array.isArray(payload)) return payload.filter((r) => r && (r.slug || r.name));
  if (!payload || typeof payload !== "object") return [];
  for (const key of ["retailers", "items", "results", "data"]) {
    if (Array.isArray(payload[key])) return payload[key].filter((r) => r && (r.slug || r.name));
  }
  const rows = Object.values(payload);
  return rows.length && rows.every((r) => r && typeof r === "object" && (r.slug || r.name))
    ? rows
    : [];
}

/* Display name from a slug when no retailer record has loaded yet, so cards
   read "TechSpace" instead of "techspace" while /retailers is in flight. */
function prettySlug(slug) {
  return String(slug || "")
    .replace(/[-_]+/g, " ")
    .replace(/\.(ma|com|fr|net)$/i, "")
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .trim();
}
const retailerName = (slug) => (RETAILERS[slug] && RETAILERS[slug].name) || prettySlug(slug) || "Retailer";

/* Deals carry store_slugs on the multi-store compare endpoint, but a single
   offer only has retailer_slug; accept both plus array-shaped variants. */
function storeSlugs(d) {
  const raw = d.store_slugs || d.retailer_slugs ||
    (Array.isArray(d.stores) ? d.stores.map((s) => (typeof s === "string" ? s : s && s.slug)) : null) ||
    [d.retailer_slug];
  return [...new Set((Array.isArray(raw) ? raw : []).filter(Boolean))];
}

const MONO_COLORS = ["#ff0000", "#1f0d0d", "#ff575d", "#d40000", "#3d0f0f", "#a80000"];
const STATUS_LABEL = { verified: "available" };
const statusLabel = (s) => (s === "verified" ? "available" : "coming soon");
const statusClass = (s) => (s === "verified" ? "verified" : "soon");
const KIND_LABEL = { retailer: "Retailer", marketplace: "Marketplace", second_hand: "Second-hand" };

/* Retailer list is small, slow-changing and needed by every page for
   store badges/logos. Cache it in localStorage (15 min) and dedupe
   concurrent fetches so page loads never serialize on /retailers. */
const RETAILER_CACHE_KEY = "mht_retailers_v1";
const RETAILER_CACHE_TTL = 15 * 60 * 1000;
let _retailersInflight = null;

function _readRetailerCache() {
  try {
    const raw = localStorage.getItem(RETAILER_CACHE_KEY);
    if (!raw) return null;
    const { t, list } = JSON.parse(raw);
    const rows = normalizeRetailers(list);
    return rows.length && Date.now() - t < RETAILER_CACHE_TTL ? rows : null;
  } catch { return null; }
}
function _writeRetailerCache(list) {
  try { localStorage.setItem(RETAILER_CACHE_KEY, JSON.stringify({ t: Date.now(), list })); } catch {}
}
function _fetchRetailers() {
  if (!_retailersInflight) {
    _retailersInflight = api("/retailers").then((payload) => {
      const list = normalizeRetailers(payload);
      if (!list.length) throw new Error("/retailers returned no usable rows");
      list.forEach((r) => { RETAILERS[r.slug] = r; });
      _writeRetailerCache(list);
      return list;
    }).finally(() => { _retailersInflight = null; });
  }
  return _retailersInflight;
}
async function hydrateRetailers() {
  const cached = _readRetailerCache();
  if (cached) {
    cached.forEach((r) => { RETAILERS[r.slug] = r; });
    _fetchRetailers().catch(() => {});
    return cached;
  }
  return _fetchRetailers();
}

/* Brand display: prefer the component/machine maker, never the store.
   Junk or store-name brand values fall back to name-based detection. */
const JUNK_BRANDS = new Set(["default brand","sans marque","autres","n/a","na","-","hardware","techspace.ma","agagaming","agagamingg","pc gamer casa"]);
const KNOWN_BRANDS = [
  "Dell","HP","Lenovo","ASUS","MSI","Gigabyte","ASRock","Biostar","EVGA","Zotac","Palit","Sapphire","PowerColor","XFX","PNY","Inno3D","Galaxy","KFA2","Manli","PCYES",
  "NVIDIA","Intel","AMD","Corsair","Logitech","Razer","HyperX","Cooler Master","DeepCool","Lian Li","Arctic","Noctua","be quiet!","Seasonic","Thermaltake","SilverStone","Fractal Design","NZXT","Phanteks","Zalman","Fantech",
  "Ugreen","UGREEN","Baseus","Orico","Sabrent","StarTech","IOGEAR","Anker","RAPOO","Dareu","Ajazz","Royal Kludge","Keychron","Wooting","Pulsar","Vaxee","Finalmouse","ZOWIE","Attack Shark","Machenike","KOORUI","ARZOPA","Gamakay",
  "Acer","Apple","Samsung","Sony","Nintendo","Microsoft","Xbox","TP-Link","Xiaomi","AOC","LG","Philips","BenQ","ViewSonic","KTC","HKC","Prestigio","Choirooy","Trust","Speedlink","Hama","Essentieb","Genius","Edifier","JBL","Bose","Marshall","Realme","Oppo","Huawei","Honor","Tecno","Infinix","Nokia",
  "Kingston","Crucial","Lexar","SanDisk","Netac","Hiksemi","Goodram","TeamGroup","Adata","Patriot","Seagate","Western Digital","Toshiba","LaCie","G-Technology",
  "Alienware","ROG","Legion","OptiPlex","PowerEdge","ThinkPad","IdeaPad","XPS","Spectre","Envy","Pavilion","Vostro","Latitude","Precision","Chromebook","Surface","MacBook","iMac","Mac mini","Mac Studio","Mac Pro","Quest","PlayStation","PS5","Switch","Aspire","Swift","Predator","Nitro","Helios","Flow","Zephyrus","TUF","Strix","Katana","Blade","Raider","Delta","Vector","Slim","Extensa","TravelMate","Veriton","Dynabook","VAIO","Framework","Geekom","Minisforum","Beelink","GMKtec","AOOSTAR","Chuwi","GPD","Ayaneo","ONEXPLAYER","Steam Deck"
];
const BRAND_RES = KNOWN_BRANDS.map((b) => [new RegExp("\\b" + b + "\\b", "i"), b]);
const BRAND_LOOKUP = new Map(KNOWN_BRANDS.map((b) => [b.toLowerCase(), b]));

function brandOf(d) {
  const raw = (d.brand || "").trim();
  const retailerNames = new Set(Object.values(RETAILERS).map((r) => r.name.toLowerCase()));
  const junk = JUNK_BRANDS.has(raw.toLowerCase()) || retailerNames.has(raw.toLowerCase());
  if (raw && !junk) return BRAND_LOOKUP.get(raw.toLowerCase()) || raw;
  const name = d.name || "";
  if (/\b(rtx|gtx|geforce)\b/i.test(name)) return "NVIDIA";
  if (/\bradeon\b/i.test(name)) return "AMD";
  for (const [re, b] of BRAND_RES) if (re.test(name)) return b;
  return "Hardware";
}

/* Tolerates a missing/blank name: one nameless retailer row used to throw
   here and take the whole homepage store strip down with it. */
function initials(name) {
  const words = String(name == null ? "" : name).trim().split(/\s+/).filter(Boolean);
  return words.length ? words.map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "?";
}

function logoImg(slug, cls = "") {
  const name = retailerName(slug);
  return `<img class="${cls}" src="/images/logos/${slug}.webp" alt="${esc(name)}"
    loading="lazy" onerror="this.remove()">`;
}

function storeBadge(slug) {
  const name = retailerName(slug);
  return `<i class="lgc sm" title="${esc(name)}"><img src="/images/logos/${slug}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=ini>${initials(name)}</span>'"></i>`;
}

/* ---------------- deal card ---------------- */
function dealCard(d) {
  /* Two different signals, labelled differently on purpose:
     - drop_pct is an observed price change between the two latest
       scraped observations (verified by MHT data);
     - on_sale/regular_price is the retailer's own claimed discount,
       shown as "Promo" so it is never mistaken for a verified drop. */
  const salePct = d.on_sale && d.regular_price && d.price
    ? Math.round((1 - d.price / d.regular_price) * 100) : null;
  const dropPct = d.drop_pct != null && d.drop_pct < 0 ? Math.abs(d.drop_pct) : null;
  const drop = dropPct
    ? `<span class="off" title="Observed price drop between the two latest checks">−${dropPct.toFixed(0)}%</span>`
    : salePct
      ? `<span class="off promo" title="Retailer-listed promotion, not a verified price drop">Promo</span>`
      : "";
  const ph = `<span class="ph" style="font-size:34px">${esc(initials(d.brand || d.name))}</span>`;
  const img = d.image_url
    ? `<img src="${esc(d.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="${esc(ph)}">`
    : ph;
  const slugs = storeSlugs(d);
  const names = slugs.map(retailerName);
  const circles = slugs.slice(0, 4).map((sl) => {
    const name = retailerName(sl);
    const ini = initials(name);
    return `<span class="lgc" title="${esc(name)}">
      <img src="/images/logos/${sl}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=ini>${ini}</span>'">
    </span>`;
  }).join("");
  const more = slugs.length > 4 ? `<span class="lgc-more">+${slugs.length - 4}</span>` : "";
  /* No badges in the payload: say how many shops stock it instead of
     leaving an empty row under the price. */
  const shopCount = d.offer_count > 0
    ? `<span class="store-count">${d.offer_count} shop${d.offer_count === 1 ? "" : "s"}</span>`
    : "";
  const storeCell = circles ? `${circles}${more}` : shopCount;
  return `<article class="pcard" data-pid="${d.product_id}">
    <div class="img">${drop}${img}</div>
    <div class="brand">${esc(brandOf(d))}</div>
    <div class="nm" title="${esc(d.name)}">${esc(d.name)}</div>
    <div class="pr"><b>${d.price != null ? Number(d.price).toLocaleString("fr-MA", {maximumFractionDigits: 0}) : "\u2014"}</b><span class="cur">${esc(d.currency || "MAD")}</span></div>
    <div class="ret"><span class="stores-l" title="${esc(names.join(", "))}">${storeCell}</span><a class="go lk" href="/product?id=${d.product_id}" onclick="event.stopPropagation()">Details</a><span class="go">Compare →</span></div>
  </article>`;
}

function bindDealCards(grid) {
  $$(".pcard", grid).forEach((c) => {
    const pid = +c.dataset.pid;
    /* Warm the drawer payload on hover/touch-down so the click usually
       resolves from cache or an in-flight request instead of a cold
       fetch. pointerenter covers mice, pointerdown fires ~100ms before
       click on touch. */
    const warm = () => drawerPrefetch(pid);
    c.addEventListener("pointerenter", warm);
    c.addEventListener("pointerdown", warm);
    c.addEventListener("click", () => openDrawer(pid));
  });
}

/* ---------------- product drawer ----------------
   Two API calls per open (product + market comparison); the comparison
   is the slow one and can 5xx through the proxy. It used to be swallowed
   by .catch(() => null) and rendered as "no purchasable offers" - a false
   out-of-stock claim that a refresh "fixed". Now: failures get an
   explicit retry state, successes are cached for 5 min (the edge TTL),
   and hovering a card prefetches. */
const DRAWER_TTL = 5 * 60 * 1000;
const drawerCache = new Map();    // productId -> { prod, comp, at }
const drawerPending = new Map();  // productId -> Promise

function drawerPrefetch(productId) {
  const hit = drawerCache.get(productId);
  if (hit && Date.now() - hit.at < DRAWER_TTL) return;
  if (drawerPending.has(productId)) return;
  const p = Promise.all([
    api(`/products/${productId}`),
    api(`/products/${productId}/market-comparison?freshness_hours=${FRESH_H}`)
      .then((comp) => ({ comp, compFailed: false }))
      .catch(() => ({ comp: null, compFailed: true })),
  ]).then(([prod, c]) => {
    if (!c.compFailed) {
      drawerCache.set(productId, { prod, comp: c.comp, at: Date.now() });
    }
  }).catch(() => {}).finally(() => drawerPending.delete(productId));
  drawerPending.set(productId, p);
}

/* Phase 1: everything that only needs /products/{id} - header, specs,
   links. Renders as soon as the fast call lands. */
function renderDrawerShell(body, prod, productId) {
  const ini = initials(prod.brand || prod.name);
  const img = prod.image_url
    ? `<img src="${esc(prod.image_url)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=ph>${ini}</div>'">`
    : `<div class="ph">${ini}</div>`;
  body.innerHTML = `
    <div class="d-head">${img}
      <div><h2>${esc(prod.name)}</h2>
      <div class="brand" id="dBrand">${esc(brandOf({ brand: prod.brand, name: prod.name }))}</div></div>
    </div>
    <div id="dOffers"><div class="skeleton"></div><div class="skeleton"></div></div>
    <div class="d-cta"><a class="btn sm" href="/product?id=${productId}"><span>Open full product page</span></a></div>
    <div class="d-note">In-stock offers seen within ${FRESH_H}h are shown. Historical prices remain available via the API.</div>
    ${(() => { const rows = specRows(prod); return rows.length ? `<div class="spec-sheet">
      <span class="kicker">Specifications</span>
      <dl>${rows.map((r) => `<div class="srow"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join("")}</dl>
    </div>` : ""; })()}`;
}

/* Phase 2: the offers block, once market-comparison resolves (or fails). */
function renderDrawerOffers(body, prod, comp, compFailed, productId) {
  const box = body.querySelector("#dOffers");
  if (!box) return;
  if (compFailed || !comp) {
    box.innerHTML = `<div class="d-note">Offers are temporarily unavailable.</div>` +
      `<div class="d-cta"><button type="button" class="btn sm" id="dRetry"><span>Refresh</span></button></div>`;
    const retry = box.querySelector("#dRetry");
    if (retry) retry.addEventListener("click", (e) => {
      e.preventDefault();
      openDrawer(productId);
    });
    return;
  }
  // A retailer can have multiple feeds/listings for one canonical product.
  // Keep its cheapest current offer so the drawer matches the homepage's
  // cross-retailer comparison instead of repeating one shop six times.
  const bestByRetailer = new Map();
  for (const o of (comp.offers || []).slice().sort(byPrice)) {
    const key = o.retailer_slug || o.retailer_name || String(o.listing_id);
    if (!bestByRetailer.has(key)) bestByRetailer.set(key, o);
  }
  const offers = [...bestByRetailer.values()].sort(byPrice);
  const best = cheapest(offers);
  const brandEl = body.querySelector("#dBrand");
  if (brandEl) {
    brandEl.innerHTML = `${esc(brandOf({ brand: prod.brand, name: prod.name }))} · ${offers.length} retailer${offers.length === 1 ? "" : "s"}`;
  }
  box.innerHTML = `
    ${best ? `<div class="d-best">
      <span class="kicker">Lowest price</span>
      <div class="big">${fmtShort(best.price, best.currency)} <small>at ${esc(best.retailer_name || "")}</small></div>
      <div class="at">${esc(best.availability || "in stock")} · seen ${timeAgo(best.last_seen_at)}</div>
    </div>` : `<div class="d-note">No purchasable offers right now: out-of-stock or stale listings are hidden by design.</div>`}
    <div class="d-rows">
      ${offers.map((o) => {
        const inner = `
          <div class="rn">${storeBadge(o.retailer_slug)}<span class="rname">${esc(o.retailer_name || "Retailer")}</span>${availBadge(o.availability)}</div>
          <span class="ra">${timeAgo(o.last_seen_at)}</span>
          <span class="rp">${o.price != null ? fmtShort(o.price, o.currency) : "—"}</span>`;
        return o.url
          ? `<a class="d-row${o === best ? " best" : ""}" href="${esc(o.url)}" target="_blank" rel="noopener">${inner}</a>`
          : `<div class="d-row${o === best ? " best" : ""}">${inner}</div>`;
      }).join("")}
    </div>
    ${best && best.url ? `<div class="d-cta"><a class="btn red sm" href="${esc(best.url)}" target="_blank" rel="noopener"><span>Visit cheapest retailer</span></a></div>` : ""}`;
}

async function openDrawer(productId) {
  $("#scrim").classList.add("on");
  $("#drawer").classList.add("on");
  const body = $("#drawerBody");
  body.innerHTML = `<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>`;
  // A hover-prefetch may still be in flight: awaiting it lands its result
  // in drawerCache, so the reads below resolve instantly.
  if (drawerPending.has(productId)) {
    await drawerPending.get(productId).catch(() => {});
  }
  const hit = drawerCache.get(productId);
  const fresh = hit && Date.now() - hit.at < DRAWER_TTL;
  const prodP = fresh ? Promise.resolve(hit.prod) : api(`/products/${productId}`);
  const compP = fresh
    ? Promise.resolve({ comp: hit.comp, compFailed: false })
    : api(`/products/${productId}/market-comparison?freshness_hours=${FRESH_H}`)
        .then((comp) => ({ comp, compFailed: false }))
        .catch(() => ({ comp: null, compFailed: true }));
  try {
    const prod = await prodP;
    renderDrawerShell(body, prod, productId);
    const { comp, compFailed } = await compP;
    renderDrawerOffers(body, prod, comp, compFailed, productId);
    if (!compFailed) drawerCache.set(productId, { prod, comp, at: Date.now() });
  } catch (e) {
    body.innerHTML = `<div class="empty">Could not load product details.</div>`;
  }
}
function closeDrawer() {
  $("#scrim").classList.remove("on");
  $("#drawer").classList.remove("on");
}

/* Broken-image fallback, page-independent: dealCard() emits data-fallback
   markup instead of an inline onerror so the placeholder HTML lives in
   one place. Pages used to register their own capture listener
   (app.js, category.js) and search.html shipped with none - broken
   retailer images stayed broken on search. One listener here covers
   every page; the sweep catches images that failed before this script
   ran. */
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.dataset.fallback) t.outerHTML = t.dataset.fallback;
}, true);
{
  const sweep = () =>
    document.querySelectorAll("img[data-fallback]").forEach((im) => {
      if (im.complete && im.naturalWidth === 0) im.outerHTML = im.dataset.fallback;
    });
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", sweep, { once: true });
  else sweep();
}
