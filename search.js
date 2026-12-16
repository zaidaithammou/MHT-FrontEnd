/* MHT search page - full-text product search across every category
   with sort and paging. Results render as standard deal cards. */
const PAGE = 48;
const params = new URLSearchParams(location.search);

let query = (params.get("q") || "").trim();
let sort = params.get("sort") || "relevance";
let deals = [];
let offset = 0;
let loading = false;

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
  if (!deals.length) {
    grid.innerHTML = `<div class="empty">${query
      ? `No products match “${esc(query)}”. Try a brand, model or component name.`
      : "Type something in the search box to compare prices across Moroccan retailers."}</div>`;
  } else {
    grid.innerHTML = deals.map(dealCard).join("");
    bindDealCards(grid);
  }
  $("#loadMore").style.display = deals.length === PAGE ? "" : "none";
  $("#searchSub").textContent = deals.length
    ? `${deals.length} result${deals.length === 1 ? "" : "s"} for “${query}”, live prices across every tracked retailer.`
    : "Live prices across every tracked retailer.";
}

async function load(append = false) {
  if (loading || !query) { if (!query) render(); return; }
  loading = true;
  const off = append ? offset : 0;
  if (!append) renderSkeleton();
  try {
    const url = `/deals?limit=${PAGE}&offset=${off}&sort=${sort}` +
      `&freshness_hours=${FRESH_H}&q=` + encodeURIComponent(query);
    const list = await api(url);
    deals = append
      ? [...deals, ...list.filter((d) => !deals.some((x) => x.product_id === d.product_id))]
      : list;
    offset += list.length;
    render();
    if (!append && list.length === 0) $("#loadMore").style.display = "none";
  } catch (e) {
    console.error(e);
    if (!append) $("#dealGrid").innerHTML = `<div class="empty">Could not load results.</div>`;
  } finally {
    loading = false;
  }
}

function syncUrl() {
  const u = new URL(location.href);
  u.searchParams.set("q", query);
  if (sort !== "relevance") u.searchParams.set("sort", sort);
  else u.searchParams.delete("sort");
  history.replaceState(null, "", u);
}

function applyQuery(q) {
  query = (q || "").trim();
  $("#searchInput").value = query;
  offset = 0; deals = [];
  document.title = query
    ? `“${query}” prices in Morocco | MHT search`
    : "MHT: Search PC hardware prices in Morocco";
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && query) {
    metaDesc.content = `Live prices for “${query}” across Moroccan retailers: GPUs, CPUs, RAM, storage, laptops and peripherals on MHT.`;
  }
  syncUrl();
  load();
}

$("#searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  applyQuery($("#searchInput").value);
});
$("#dealSort").addEventListener("change", (e) => {
  sort = e.target.value;
  offset = 0; deals = [];
  syncUrl();
  load();
});
$("#loadMore").addEventListener("click", () => load(true));
$("#drawerClose").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());

/* boot */
$("#searchInput").value = query;
$("#searchTitle").textContent = query ? `Results for “${query}”` : "Search results";
const selEl = $("#dealSort");
if (sort !== "relevance") selEl.value = sort;
renderCategoryTiles($("#subNav"));
hydrateRetailers().catch(() => []);
applyQuery(query);
if (window.MHT_SEO) MHT_SEO.apply();
