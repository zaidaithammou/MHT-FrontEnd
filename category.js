/* MHT category page - full catalogue for one category with sort,
   facet filters and paging. */
const PAGE = 48;
const params = new URLSearchParams(location.search);
const catId = params.get("cat") || "";
const cat = catById(catId);
/* Hold ads until the category is confirmed - ads.js checks this. */
window.__MHT_ADS_HOLD = true;

const isDrop = cat && cat.action === "drop";
const facets = !isDrop && cat ? categoryFacets(cat.id) : [];

let deals = [];
let offset = 0;
let sort = params.get("sort") || (isDrop ? "discount" : "relevance");
let loading = false;
const sel = {}; // facetKey -> selected option index

function catQuery() {
  return isDrop ? "" : (cat.kw || "");
}
function catEx() {
  return isDrop ? "" : (cat.ex || "");
}

/* ---------------- facet filter panel ---------------- */
function activeCount() {
  return Object.keys(sel).filter((k) => sel[k] != null).length;
}

function renderFilters() {
  const el = $("#filters");
  if (!el) return;
  const layout = el.closest(".cat-layout");
  if (!facets.length) {
    el.style.display = "none";
    if (layout) layout.classList.add("no-filters");
    return;
  }
  el.style.display = "";
  if (layout) layout.classList.remove("no-filters");
  el.innerHTML = `
    <div class="f-head">
      <span class="kicker">Filters</span>
      <button class="f-clear" id="fClear" ${activeCount() ? "" : "disabled"}>Clear all</button>
    </div>
    ${facets.map((f) => `
      <div class="f-group">
        <div class="f-label">${esc(f.label)}</div>
        <div class="f-opts">
          ${f.options.map((o, i) =>
            `<button class="f-opt${sel[f.key] === i ? " on" : ""}" data-fk="${esc(f.key)}" data-i="${i}">${esc(o.label)}</button>`
          ).join("")}
        </div>
      </div>`).join("")}`;
  $$(".f-opt", el).forEach((b) => b.addEventListener("click", () => {
    const fk = b.dataset.fk, i = +b.dataset.i;
    if (sel[fk] === i) delete sel[fk]; else sel[fk] = i;
    offset = 0; deals = [];
    renderFilters();
    load();
  }));
  const clear = $("#fClear", el);
  if (clear) clear.addEventListener("click", () => {
    for (const k of Object.keys(sel)) delete sel[k];
    offset = 0; deals = [];
    renderFilters();
    load();
  });
}

function facetParams() {
  // Returns {fq:[], ex:[], params:URLSearchParams-ish string}
  const fq = [], ex = [], extra = [];
  for (const f of facets) {
    const i = sel[f.key];
    if (i == null) continue;
    const o = f.options[i];
    if (!o) continue;
    if (o.q) fq.push(o.q);
    if (o.spec) fq.push(o.spec);
    if (o.ex) ex.push(o.ex);
    if (o.pmin != null) extra.push(`pmin=${o.pmin}`);
    if (o.pmax != null) extra.push(`pmax=${o.pmax}`);
    if (o.minOffers != null) extra.push(`min_offers=${o.minOffers}`);
  }
  return { fq, ex, extra };
}

/* ---------------- subnav ---------------- */
function renderSubnav() {
  const el = $("#subNav");
  if (!el) return;
  renderCategoryTiles(el, catId);
}

function renderSkeleton() {
  const grid = $("#dealGrid");
  grid.innerHTML = Array(12).fill(0).map(() => `
    <div class="card-skeleton">
      <div class="sk-img"></div>
      <div class="sk-line sk-title"></div>
      <div class="sk-line sk-sub"></div>
      <div class="sk-line sk-price"></div>
    </div>
  `).join("");
}

function render() {
  const grid = $("#dealGrid");
  let list = deals;
  if (isDrop) list = list.filter((d) => d.on_sale);
  if (!list.length) {
    grid.innerHTML = `<div class="empty">${activeCount() ? "No items match the selected filters." : isDrop ? "No items on sale right now. Promotions appear here as retailers mark them." : "No live deals in this category yet. Check back after the next scrape run."}</div>`;
  } else {
    grid.innerHTML = list.map(dealCard).join("");
    bindDealCards(grid);
  }
  $("#loadMore").style.display = deals.length === PAGE || (isDrop && deals.length >= PAGE) ? "" : "none";
}

async function load(append = false) {
  if (loading) return;
  loading = true;
  const off = append ? offset : 0;
  if (!append) renderSkeleton();
  try {
    const fp = facetParams();
    let url = `/deals?limit=${PAGE}&offset=${off}&sort=${sort}&freshness_hours=${FRESH_H}`;
    if (isDrop) url += "&sale_only=1";
    // Authoritative filter: AI-assigned specs.category - keyword soup
    // let keyboards into HDD pages and projectors into Laptops.
    const useCat = !isDrop && cat && cat.id && cat.id !== "stores";
    if (useCat) url += "&cat=" + encodeURIComponent(cat.id);
    else if (catQuery()) url += "&q=" + encodeURIComponent(catQuery());
    for (const f of fp.fq) url += "&fq=" + encodeURIComponent(f);
    const allEx = useCat ? fp.ex.filter(Boolean).join("|") : [catEx(), ...fp.ex].filter(Boolean).join("|");
    if (allEx) url += "&ex=" + encodeURIComponent(allEx);
    if (fp.extra.length) url += "&" + fp.extra.join("&");
    const list = await api(url);
    deals = append
      ? [...deals, ...list.filter((d) => !deals.some((x) => x.product_id === d.product_id))]
      : list;
    offset += list.length;
    render();
    if (!append && list.length === 0) $("#loadMore").style.display = "none";
  } catch (e) {
    console.error(e);
    if (!append) $("#dealGrid").innerHTML = `<div class="empty">Could not load deals.</div>`;
  } finally {
    loading = false;
  }
}

/* ---------------- editorial guide block ----------------
   Each category gets its own intro + buying notes from cat-guides.js;
   pages without editorial (bf, stores, parent groups) hide the block. */
function renderGuide() {
  const el = $("#catGuide");
  if (!el) return;
  const g = cat && !isDrop ? catGuide(cat.id) : null;
  if (!g) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `
    <div class="cg-head"><span class="kicker">Buying guide</span></div>
    <p class="cg-intro">${esc(g.intro)}</p>
    <ul class="cg-points">${g.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
    ${g.guide ? `<a class="cg-link" href="${esc(g.guide.href)}">${esc(g.guide.label)} →</a>` : ""}`;
}

/* BreadcrumbList structured data: Home > Category. */
function injectBreadcrumb() {
  if (!cat || document.getElementById("mht-breadcrumb-ld")) return;
  const label = isDrop ? "Deals" : cat.label;
  const ld = document.createElement("script");
  ld.type = "application/ld+json";
  ld.id = "mht-breadcrumb-ld";
  ld.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: location.origin + "/" },
      { "@type": "ListItem", position: 2, name: label, item: location.href },
    ],
  });
  document.head.appendChild(ld);
}

function boot() {
  const label = cat ? cat.label : "Deals";
  // "All Stores" is a shortcut tile, not a catalogue - the stores
  // directory is the canonical page (the Pages Function 301s too).
  if (cat && cat.action === "stores") {
    location.replace("/stores");
    return;
  }
  // Parent groups (storage, streaming) are dropdown containers, not
  // catalogue pages - they have no keyword query of their own.
  if (!cat || cat.children) {
    window.__MHT_ADS_BLOCK = true; if (window.MHT_ADS) window.MHT_ADS.block();
    // Unknown category id: honest empty state, keep it out of the index.
    document.title = "Category not found | MHT";
    const metaRobots = document.createElement("meta");
    metaRobots.name = "robots";
    metaRobots.content = "noindex,follow";
    document.head.appendChild(metaRobots);
    $("#catTitle").textContent = "Category not found";
    $("#catSub").textContent = "That category does not exist. Pick one from the menu above.";
    $("#dealGrid").innerHTML =
      `<div class="empty">Unknown category “${esc(catId)}”. <a href="/">Back to deals</a> or browse the <a href="/stores">store directory</a>.</div>`;
    $("#loadMore").style.display = "none";
    renderSubnav();
    return;
  }
  document.title = isDrop
    ? "Black Friday hardware deals in Morocco: price drops & promos | MHT"
    : `${label} prices in Morocco | compare live deals | MHT`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.content = isDrop
      ? "Black Friday & promotional hardware deals in Morocco, with live price drops sorted by discount across every tracked retailer."
      : `Compare ${label.toLowerCase()} prices across Moroccan retailers: live deals, price drops and Discord alerts on MHT.`;
  }
  $("#catTitle").textContent = label;
  $("#catSub").textContent = isDrop
    ? "Products currently on sale at Moroccan retailers: Black Friday & promotions, sorted by discount."
    : "Live prices across every tracked retailer, sorted and filterable.";
  const selEl = $("#dealSort");
  if (selEl && sort !== "relevance") selEl.value = sort;
  renderSubnav();
  renderGuide();
  injectBreadcrumb();
  renderFilters();
  renderSkeleton();
  load();
  if (window.MHT_ADS) window.MHT_ADS.release();
  if (window.MHT_SEO) MHT_SEO.apply();
}

$("#dealSort").addEventListener("change", (e) => {
  sort = e.target.value;
  offset = 0; deals = [];
  load();
});
$("#loadMore").addEventListener("click", () => load(true));
$("#drawerClose").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.dataset.fallback) t.outerHTML = t.dataset.fallback;
}, true);

/* Boot immediately: /deals no longer waits on /retailers. RETAILERS is
   populated synchronously from localStorage when cached, otherwise the
   background fetch lands well before the deals response does. */
hydrateRetailers().catch(() => []);
boot();
