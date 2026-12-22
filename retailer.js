/* MHT retailer detail page - /retailer?s=<slug>
   Per-store view: identity, tracked-offer count, website, and the
   products where this store currently holds the cheapest verified
   in-stock offer (via /deals?retailer=). */
const PAGE = 48;
const slug = (new URLSearchParams(location.search).get("s") || "").trim().toLowerCase();
/* Hold ads until the store is confirmed real - ads.js checks this. */
window.__MHT_ADS_HOLD = true;

let retailer = null;
let deals = [];
let offset = 0;
let loading = false;

function fail(msg) {
  window.__MHT_ADS_BLOCK = true; if (window.MHT_ADS) window.MHT_ADS.block();
  const m = document.createElement("meta");
  m.name = "robots"; m.content = "noindex,follow";
  document.head.appendChild(m);
  document.title = "Store not found | MHT";
  $("#rtName").textContent = "Store not found";
  $("#rtSub").textContent = msg;
  $("#rtLogo").innerHTML = "";
  $("#rtFacts").innerHTML = "";
  $("#dealGrid").innerHTML =
    `<div class="empty">Unknown store “${esc(slug)}”. <a href="/stores">Browse all stores</a>.</div>`;
  $("#loadMore").style.display = "none";
}

function renderHead() {
  const r = retailer;
  const status = r.integration_status || "verified";
  const live = status === "verified" && (r.listing_count || 0) > 0;
  document.title = `${r.name} hardware prices in Morocco | tracked by MHT`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.content = `${r.name}: ${r.listing_count || 0} hardware listings tracked by MHT. Compare live prices, see price history and find the cheapest verified offers in Morocco.`;
  }
  $("#crumbs").innerHTML =
    `<a href="/">Home</a><span>/</span><a href="/stores">Stores</a><span>/</span><span>${esc(r.name)}</span>`;
  $("#rtLogo").innerHTML =
    `<img src="/images/logos/${esc(r.slug)}.webp" alt="${esc(r.name)}" onerror="this.outerHTML='<span class=mono>${initials(r.name)}</span>'">`;
  $("#rtName").textContent = r.name;
  const shown = live ? "verified" : "coming_soon";
  $("#rtSub").innerHTML =
    `${KIND_LABEL[r.kind] || esc(r.kind || "Retailer")} · ` +
    `<span class="status ${statusClass(shown)}">${statusLabel(shown)}</span>`;

  const facts = [
    ["Tracked listings", (r.listing_count || 0).toLocaleString("fr-MA")],
    ["Type", KIND_LABEL[r.kind] || prettySlug(r.kind || "retailer")],
    ["Status", live ? "Live - actively scraped" : status === "verified" ? "Verified source" : prettySlug(status)],
  ];
  if (r.website) facts.push(["Website", `<a href="${esc(r.website)}" target="_blank" rel="noopener">${esc(r.website.replace(/^https?:\/\//, ""))} ↗</a>`]);
  $("#rtFacts").innerHTML = facts.map(([k, v]) => `<div class="ps"><span>${k}</span><b>${v}</b></div>`).join("");
  $("#rtNote").textContent =
    `MHT monitors ${r.name} listings automatically. Only offers verified in stock within the last ${FRESH_H} hours appear below; historical observations are kept even when an offer goes stale or sells out.`;
  $("#rtGridTitle").textContent = `Live prices at ${r.name}`;

  if (!document.getElementById("mht-breadcrumb-ld")) {
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.id = "mht-breadcrumb-ld";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: location.origin + "/" },
        { "@type": "ListItem", position: 2, name: "Stores", item: location.origin + "/stores" },
        { "@type": "ListItem", position: 3, name: r.name, item: location.href },
      ],
    });
    document.head.appendChild(ld);
  }
}

function renderSkeleton() {
  $("#dealGrid").innerHTML = Array(8).fill(0).map(() => `
    <div class="card-skeleton"><div class="sk-img"></div>
    <div class="sk-line sk-title"></div><div class="sk-line sk-sub"></div>
    <div class="sk-line sk-price"></div></div>`).join("");
}

function render() {
  const grid = $("#dealGrid");
  if (!deals.length) {
    grid.innerHTML = `<div class="empty">No live offers from ${esc(retailer.name)} right now. Listings reappear after the next scrape run.</div>`;
  } else {
    grid.innerHTML = deals.map(dealCard).join("");
    bindDealCards(grid);
  }
  $("#loadMore").style.display = deals.length === PAGE ? "" : "none";
}

async function load(append = false) {
  if (loading || !retailer) return;
  loading = true;
  const off = append ? offset : 0;
  if (!append) renderSkeleton();
  try {
    const list = await api(
      `/deals?limit=${PAGE}&offset=${off}&sort=price_asc&freshness_hours=${FRESH_H}&retailer=${encodeURIComponent(slug)}`);
    deals = append
      ? [...deals, ...list.filter((d) => !deals.some((x) => x.product_id === d.product_id))]
      : list;
    offset += list.length;
    render();
  } catch (e) {
    console.error(e);
    if (!append) $("#dealGrid").innerHTML = `<div class="empty">Could not load offers.</div>`;
  } finally {
    loading = false;
  }
}

async function boot() {
  if (!slug) { fail("Missing store slug."); return; }
  hydrateRetailers().catch(() => []);
  renderCategoryTiles($("#subNav"));
  try {
    retailer = await api(`/retailers/${encodeURIComponent(slug)}`);
  } catch (e) {
    console.error(e);
    fail("This store is not tracked by MHT.");
    return;
  }
  renderHead();
  load();
  if (window.MHT_ADS) window.MHT_ADS.release();
  if (window.MHT_SEO) MHT_SEO.apply();
}

$("#loadMore").addEventListener("click", () => load(true));
$("#drawerClose").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());

boot();
