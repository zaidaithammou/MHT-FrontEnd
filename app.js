/* MHT storefront - consumes /api/v1 public endpoints only.
   Shared helpers live in common.js, category defs in categories.js. */

/* ---------------- stats ----------------
   Four counters filled from /api/v1/stats. The endpoint has answered with
   flat keys, wrapped values and numeric strings at different times, and a
   failed request used to leave the "-" placeholders behind a silent catch,
   so the section just looked empty. Look numbers up by alias, walk one level
   into wrappers, retry once, and log when it really fails. */
const STAT_ALIASES = {
  retailers: ["retailers", "retailer_count", "total_retailers", "stores", "store_count", "sources", "marketplaces"],
  products: ["products", "product_count", "total_products", "catalog", "catalog_size"],
  observations: ["observations", "price_observations", "observation_count", "total_observations", "prices", "price_points"],
  events: ["events", "price_events", "event_count", "total_events", "drops", "price_drops", "alerts"],
};

/* Flatten {counts:{...}} / {total_retailers: 12} style payloads into one
   lookup keyed by letters only, so "total_retailers", "totalRetailers" and
   "Retailers" all land on the same slot. Arrays count as their length. */
function flattenStats(value, out = {}, depth = 0) {
  if (!value || typeof value !== "object" || depth > 2) return out;
  for (const [k, v] of Object.entries(value)) {
    const key = String(k).toLowerCase().replace(/[^a-z]/g, "");
    if (!key) continue;
    if (Array.isArray(v)) { if (!(key in out)) out[key] = v.length; continue; }
    if (v && typeof v === "object") { flattenStats(v, out, depth + 1); continue; }
    if (!(key in out)) out[key] = v;
  }
  return out;
}

function statValue(stats, name) {
  const flat = flattenStats(stats);
  for (const alias of STAT_ALIASES[name] || [name]) {
    const key = alias.toLowerCase().replace(/[^a-z]/g, "");
    if (!(key in flat)) continue;
    const raw = flat[key];
    const n = typeof raw === "number" ? raw : Number(String(raw).replace(/[^\d.-]/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function paintStats(stats) {
  let filled = 0;
  $$("[data-stat]").forEach((el) => {
    const n = statValue(stats, el.dataset.stat);
    if (n == null) return;
    el.textContent = n.toLocaleString("fr-MA");
    el.dataset.filled = "1";
    filled += 1;
  });
  return filled;
}

/* /stats is the only source of four numbers, but the retailer count is known
   locally as soon as the retailer list lands: use it rather than leaving a
   dash when the counters endpoint is down. */
function paintRetailerCountFallback() {
  const el = document.querySelector('[data-stat="retailers"]');
  const n = Object.keys(RETAILERS).length;
  if (el && !el.dataset.filled && n) {
    el.textContent = n.toLocaleString("fr-MA");
    el.dataset.filled = "1";
  }
}

async function loadStats(attempt = 0) {
  try {
    const stats = await api("/stats");
    if (!paintStats(stats)) {
      console.warn("MHT: /api/v1/stats returned no recognisable counters", stats);
    }
  } catch (e) {
    if (attempt < 1) {
      setTimeout(() => loadStats(attempt + 1), 1200);
      return;
    }
    console.warn("MHT: /api/v1/stats unavailable, counters left as placeholders", e);
  }
  paintRetailerCountFallback();
}

/* ---------------- retailers ---------------- */
function retailerCard(r, i = 0) {
  const color = MONO_COLORS[i % MONO_COLORS.length];
  const fg = color === "#1f0d0d" || color === "#3d0f0f" ? "#fff" : color;
  const status = r.integration_status || "verified";
  const live = status === "verified" && (r.listing_count || 0) > 0;
  const shown = live ? "verified" : "coming_soon";
  return `<div class="store-card">
    <div class="lg">
      <span class="mono" style="color:${fg}">${initials(r.name)}</span>
      ${logoImg(r.slug)}
    </div>
    <div class="t"><div class="name">${esc(r.name || prettySlug(r.slug))}</div>
    <div class="meta"><span class="kind">${esc(KIND_LABEL[r.kind] || prettySlug(r.kind) || "Retailer")}</span>
    <span class="status ${statusClass(shown)}">${statusLabel(shown)}</span></div></div>
  </div>`;
}

function renderSubnav() {
  renderCategoryTiles($("#subNav"));
}

/* One malformed retailer row used to throw out of .map() and blank the whole
   strip, so cards are built one at a time and a bad row is skipped. */
function retailerCardSafe(r, i) {
  try {
    return retailerCard(r, i);
  } catch (e) {
    console.warn("MHT: skipped a retailer card", r, e);
    return "";
  }
}

function marqueeHasCards() {
  const el = $("#retailerMarquee");
  return !!(el && el.querySelector(".store-card"));
}

function renderMarquee(list) {
  const rows = (list || []).filter(Boolean);
  const html = rows.map(retailerCardSafe).join("");
  if (!html) return false;
  const wrap = $(".marquee-wrap");
  if (wrap) wrap.classList.remove("is-empty");
  $("#retailerMarquee").innerHTML = html + html;   // seamless loop
  return true;
}

/* Last resort for the store strip. The deals payload names the shops that
   stock each product, and their logos ship with the site, so the wall can be
   rebuilt from slugs already on the page when /retailers is unavailable
   instead of disappearing behind a note. */
function retailerRowsFromDeals() {
  const seen = new Map();
  (deals || []).forEach((d) => storeSlugs(d).forEach((slug) => {
    if (seen.has(slug)) return;
    seen.set(slug, {
      slug,
      name: prettySlug(slug),
      kind: /market|facebook|avito|jual/i.test(slug) ? "marketplace" : "retailer",
      integration_status: "verified",
      listing_count: 1,
    });
  }));
  return [...seen.values()];
}

function renderMarqueeFallback() {
  const wrap = $(".marquee-wrap");
  if (wrap) wrap.classList.add("is-empty");
  $("#retailerMarquee").innerHTML =
    `<div class="marquee-empty">Retailer list is refreshing right now. <a href="/stores.html">Browse all stores</a></div>`;
}

/* Draw the strip from whatever we can get, in order of preference:
   live /retailers list, then the shops named by the deals on the page. */
function paintMarquee(list) {
  if (renderMarquee(list)) return true;
  return renderMarquee(retailerRowsFromDeals());
}

async function loadRetailers(attempt = 0) {
  try {
    const list = await hydrateRetailers();
    if (!list.length) throw new Error("/retailers returned no rows");
    paintMarquee(list);
    paintRetailerCountFallback();
  } catch (e) {
    if (attempt < 2) {
      setTimeout(() => loadRetailers(attempt + 1), 1000 + attempt * 1000);
      return;
    }
    console.warn("MHT: /api/v1/retailers unavailable, rebuilding the strip from live deals", e);
    if (!paintMarquee([]) && !marqueeHasCards()) renderMarqueeFallback();
  }
}

/* ---------------- deals ----------------
   The homepage "Trending now" section shows ONLY products stocked by
   multiple retailers - every fetch carries min_stores=2, so the heavy
   best-per-category fan-out is gone entirely. */
let deals = [];
let dealsLoaded = false;
let dealOffset = 0;
const DEALS_PAGE = 24;
/* Resolved once /retailers data is ready; deals fetch runs in parallel
   and only the render waits, so store badges are correct on first paint. */
let retailersReady = Promise.resolve();

function renderDeals() {
  const grid = $("#dealGrid");
  if (!dealsLoaded && !deals.length) {
    grid.innerHTML = Array(8).fill(0).map(() => `
      <div class="card-skeleton">
        <div class="sk-img"></div>
        <div class="sk-line sk-title"></div>
        <div class="sk-line sk-sub"></div>
        <div class="sk-line sk-price"></div>
      </div>
    `).join("");
    return;
  }
  if (!deals.length) {
    grid.innerHTML = `<div class="empty">No multi-store deals match. Try another search or check back after the next scrape run.</div>`;
    return;
  }
  grid.innerHTML = deals.map(dealCard).join("");
  bindDealCards(grid);
}

async function loadDeals(append = false) {
  const offset = append ? dealOffset : 0;
  try {
    const url = `/deals?limit=${DEALS_PAGE}&offset=${offset}&sort=relevance&freshness_hours=${FRESH_H}&min_stores=2`;
    const [list] = await Promise.all([api(url), retailersReady]);
    deals = append
      ? [...deals, ...list.filter((d) => !deals.some((x) => x.product_id === d.product_id))]
      : list;
    dealOffset += list.length;
    dealsLoaded = true;
    renderDeals();
    /* /retailers may still be retrying: keep the store wall populated from
       the shops named by these deals rather than leaving it empty. */
    if (!marqueeHasCards()) paintMarquee([]);
    $("#loadMore").style.display = list.length === DEALS_PAGE ? "" : "none";
  } catch (e) {
    console.error(e);
    /* Never leave the grid looping skeletons if the request fails. */
    if (!append) {
      dealsLoaded = true;
      $("#dealGrid").innerHTML =
        `<div class="empty">Could not load deals right now. Refresh in a moment, or browse the <a href="/stores.html">store directory</a>.</div>`;
      $("#loadMore").style.display = "none";
    }
  }
}

/* ---------------- wiring ---------------- */
$("#searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#searchInput").value.trim();
  hideSuggest();
  if (q) location.href = "/search.html?q=" + encodeURIComponent(q);
});
$("#loadMore").addEventListener("click", () => loadDeals(true));
$("#drawerClose").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.dataset.fallback) t.outerHTML = t.dataset.fallback;
}, true);

/* ---------------- search suggestions ---------------- */
const suggestBox = $("#suggest");
let suggestTimer = null, suggestItems = [], suggestIdx = -1;

function hideSuggest() { suggestBox.hidden = true; suggestItems = []; suggestIdx = -1; }

async function showSuggest(q) {
  if (q.trim().length < 2) { hideSuggest(); return; }
  try {
    const list = await api(`/deals?limit=8&freshness_hours=${FRESH_H}&q=` + encodeURIComponent(q.trim()));
    suggestItems = list; suggestIdx = -1;
    if (!list.length) {
      suggestBox.innerHTML = `<div class="sug-empty">No matching products in the catalogue yet.</div>`;
      suggestBox.hidden = false;
      return;
    }
    suggestBox.innerHTML = list.map((d, i) => {
      const ini = esc(initials(d.brand || d.name));
      const img = d.image_url
        ? `<img src="${esc(d.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=ph>${ini}</span>'">`
        : `<span class="ph">${ini}</span>`;
      const stores = (d.store_slugs || []).length || d.offer_count || 0;
      return `<div class="sug" data-i="${i}">${img}<div class="sn"><b>${esc(d.name)}</b><span>${esc(d.brand || "")} · ${stores} store${stores === 1 ? "" : "s"}</span></div><span class="sp">${d.price != null ? Number(d.price).toLocaleString("fr-MA", { maximumFractionDigits: 0 }) : "\u2014"} <small>MAD</small></span></div>`;
    }).join("");
    suggestBox.hidden = false;
    $$(".sug", suggestBox).forEach((el) =>
      el.addEventListener("mousedown", (e) => { e.preventDefault(); pickSuggestion(+el.dataset.i); }));
  } catch (e) { hideSuggest(); }
}

function pickSuggestion(i) {
  const d = suggestItems[i];
  if (!d) return;
  hideSuggest();
  location.href = "/search.html?q=" + encodeURIComponent(d.name);
}

$("#searchInput").addEventListener("input", () => {
  clearTimeout(suggestTimer);
  suggestTimer = setTimeout(() => showSuggest($("#searchInput").value), 220);
});
$("#searchInput").addEventListener("blur", () => setTimeout(hideSuggest, 150));
$("#searchInput").addEventListener("keydown", (e) => {
  if (suggestBox.hidden || !suggestItems.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    suggestIdx = (suggestIdx + (e.key === "ArrowDown" ? 1 : -1) + suggestItems.length) % suggestItems.length;
    $$(".sug", suggestBox).forEach((el, i) => el.classList.toggle("on", i === suggestIdx));
  } else if (e.key === "Enter" && suggestIdx >= 0) {
    e.preventDefault(); pickSuggestion(suggestIdx);
  } else if (e.key === "Escape") hideSuggest();
});
document.addEventListener("click", (e) => { if (!e.target.closest(".search")) hideSuggest(); });

/* boot - the category subnav is built from the static category table, so it
   paints immediately and no longer waits on /retailers (it used to be
   rendered from inside loadRetailers, which left the whole category menu
   empty whenever that one request failed). Stats, retailers and deals then
   load in parallel; the deals grid only waits for retailer names, capped so
   a hanging /retailers can never hold the products back. */
const boot = (label, fn) => {
  try {
    const pending = fn();
    if (pending && typeof pending.catch === "function") {
      pending.catch((e) => console.error(`MHT: ${label} failed`, e));
    }
  } catch (e) {
    console.error(`MHT: ${label} failed`, e);
  }
};

boot("category subnav", renderSubnav);
boot("stats", loadStats);
boot("retailers", loadRetailers);
retailersReady = Promise.race([
  hydrateRetailers().catch(() => []),
  new Promise((resolve) => setTimeout(() => resolve([]), 5000)),
]);
boot("deals", loadDeals);
