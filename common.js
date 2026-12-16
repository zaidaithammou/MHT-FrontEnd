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
  if (!r.ok) throw new Error(`${path} → ${r.status}`);
  return r.json();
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
    return Array.isArray(list) && Date.now() - t < RETAILER_CACHE_TTL ? list : null;
  } catch { return null; }
}
function _writeRetailerCache(list) {
  try { localStorage.setItem(RETAILER_CACHE_KEY, JSON.stringify({ t: Date.now(), list })); } catch {}
}
function _fetchRetailers() {
  if (!_retailersInflight) {
    _retailersInflight = api("/retailers").then((list) => {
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

function initials(name) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function logoImg(slug, cls = "") {
  const r = RETAILERS[slug];
  const name = r ? r.name : slug;
  return `<img class="${cls}" src="/images/logos/${slug}.webp" alt="${esc(name)}"
    loading="lazy" onerror="this.remove()">`;
}

function storeBadge(slug) {
  const r = RETAILERS[slug];
  const name = r ? r.name : slug;
  return `<i class="lgc sm" title="${esc(name)}"><img src="/images/logos/${slug}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=ini>${initials(name)}</span>'"></i>`;
}

/* ---------------- deal card ---------------- */
function dealCard(d) {
  const salePct = d.on_sale && d.regular_price && d.price
    ? Math.round((1 - d.price / d.regular_price) * 100) : null;
  const dropPct = d.drop_pct != null && d.drop_pct < 0 ? Math.abs(d.drop_pct) : null;
  const badgePct = salePct || dropPct;
  const drop = badgePct ? `<span class="off">−${badgePct.toFixed(0)}%</span>` : "";
  const ph = `<span class="ph" style="font-size:34px">${esc(initials(d.brand || d.name))}</span>`;
  const img = d.image_url
    ? `<img src="${esc(d.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="${esc(ph)}">`
    : ph;
  const slugs = d.store_slugs || [d.retailer_slug].filter(Boolean);
  const names = slugs.map((sl) => (RETAILERS[sl] ? RETAILERS[sl].name : sl));
  const circles = slugs.slice(0, 4).map((sl) => {
    const r = RETAILERS[sl];
    const ini = initials(r ? r.name : sl);
    return `<span class="lgc" title="${esc(r ? r.name : sl)}">
      <img src="/images/logos/${sl}.webp" alt="" loading="lazy" onerror="this.outerHTML='<span class=ini>${ini}</span>'">
    </span>`;
  }).join("");
  const more = slugs.length > 4 ? `<span class="lgc-more">+${slugs.length - 4}</span>` : "";
  return `<article class="pcard" data-pid="${d.product_id}">
    <div class="img">${drop}${img}</div>
    <div class="brand">${esc(brandOf(d))}</div>
    <div class="nm" title="${esc(d.name)}">${esc(d.name)}</div>
    <div class="pr"><b>${d.price != null ? Number(d.price).toLocaleString("fr-MA", {maximumFractionDigits: 0}) : "\u2014"}</b><span class="cur">${esc(d.currency || "MAD")}</span></div>
    <div class="ret"><span class="stores-l" title="${esc(names.join(", "))}">${circles}${more}</span><span class="go">Compare →</span></div>
  </article>`;
}

function bindDealCards(grid) {
  $$(".pcard", grid).forEach((c) =>
    c.addEventListener("click", () => openDrawer(+c.dataset.pid)));
}

/* ---------------- product drawer ---------------- */
async function openDrawer(productId) {
  $("#scrim").classList.add("on");
  $("#drawer").classList.add("on");
  const body = $("#drawerBody");
  body.innerHTML = `<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>`;
  try {
    const [prod, comp] = await Promise.all([
      api(`/products/${productId}`),
      api(`/products/${productId}/market-comparison?freshness_hours=${FRESH_H}`).catch(() => null),
    ]);
    // A retailer can have multiple feeds/listings for one canonical product.
    // Keep its cheapest current offer so the drawer matches the homepage's
    // cross-retailer comparison instead of repeating one shop six times.
    const bestByRetailer = new Map();
    for (const o of ((comp && comp.offers) || []).slice().sort(byPrice)) {
      const key = o.retailer_slug || o.retailer_name || String(o.listing_id);
      if (!bestByRetailer.has(key)) bestByRetailer.set(key, o);
    }
    const offers = [...bestByRetailer.values()].sort(byPrice);
    const best = cheapest(offers);
    const ini = initials(prod.brand || prod.name);
    const img = prod.image_url
      ? `<img src="${esc(prod.image_url)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=ph>${ini}</div>'">`
      : `<div class="ph">${ini}</div>`;
    body.innerHTML = `
      <div class="d-head">${img}
        <div><h2>${esc(prod.name)}</h2>
        <div class="brand">${esc(brandOf({ brand: prod.brand, name: prod.name }))} · ${offers.length} retailer${offers.length === 1 ? "" : "s"}</div></div>
      </div>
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
            <span class="rp">${o.price != null ? fmtShort(o.price, o.currency) : "\u2014"}</span>`;
          return o.url
            ? `<a class="d-row${o === best ? " best" : ""}" href="${esc(o.url)}" target="_blank" rel="noopener">${inner}</a>`
            : `<div class="d-row${o === best ? " best" : ""}">${inner}</div>`;
        }).join("")}
      </div>
      ${best && best.url ? `<a class="d-link" href="${esc(best.url)}" target="_blank" rel="noopener">Visit cheapest retailer ↗</a>` : ""}
      <div class="d-note">In-stock offers seen within ${FRESH_H}h are shown. Historical prices remain available via the API.</div>
      ${(() => { const rows = specRows(prod); return rows.length ? `<div class="spec-sheet">
        <span class="kicker">Specifications</span>
        <dl>${rows.map((r) => `<div class="srow"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join("")}</dl>
      </div>` : ""; })()}`;
  } catch (e) {
    body.innerHTML = `<div class="empty">Could not load product details.</div>`;
  }
}
function closeDrawer() {
  $("#scrim").classList.remove("on");
  $("#drawer").classList.remove("on");
}
