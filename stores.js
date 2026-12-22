/* MHT - All Stores directory. Consumes /api/v1 public endpoints only.
   Shared helpers ($, $$, esc, api, initials, statusLabel, statusClass,
   KIND_LABEL) come from common.js - do not redeclare them here. */

/* Search normalization: "Next Level PC" must match the stored name
   "NextLevel PC" - strip everything that is not a letter or digit. */
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function storeCard(r) {
  const status = r.integration_status || "verified";
  const live = status === "verified" && (r.listing_count || 0) > 0;
  const shown = live ? status : "coming_soon";
  const count = live
    ? `<span class="cnt">${r.listing_count.toLocaleString("fr-MA")} products tracked</span>`
    : "";
  const site = r.website
    ? `<a class="visit" href="${esc(r.website)}" target="_blank" rel="noopener">Visit store ↗</a>`
    : "";
  return `<article class="dcard" data-name="${esc(r.name.toLowerCase())}" data-kind="${esc(r.kind)}" data-status="${live ? "live" : status === "verified" ? "verified" : "soon"}">
    <div class="dl">
      <span class="mono" style="color:#ff0000">${initials(r.name)}</span>
      <img src="/images/logos/${r.slug}.webp" alt="${esc(r.name)}" loading="lazy" onerror="this.remove()">
    </div>
    <div class="top">
      <div><div class="nm"><a href="/retailer?s=${encodeURIComponent(r.slug)}">${esc(r.name)}</a></div>
      <div class="kind">${KIND_LABEL[r.kind] || esc(r.kind)}</div></div>
      <span class="status ${statusClass(shown)}">${statusLabel(shown)}</span>
    </div>
    <div class="meta">${count}${site}<a class="rt-link" href="/retailer?s=${encodeURIComponent(r.slug)}">Tracked prices →</a></div>
  </article>`;
}

let retailers = [];
let filter = "all";
let query = "";

function render() {
  const q = norm(query.trim());
  const list = retailers.filter((r) => {
    if (q && !norm(r.name).includes(q)) return false;
    if (filter === "live") return r.integration_status === "verified" && (r.listing_count || 0) > 0;
    if (filter === "soon") return !(r.integration_status === "verified" && (r.listing_count || 0) > 0);
    if (filter !== "all" && r.kind !== filter) return false;
    return true;
  });
  $("#storeGrid").innerHTML = list.length
    ? list.map(storeCard).join("")
    : `<div class="empty">No stores match. Try another filter.</div>`;
  $("#storeCount").textContent = `Showing ${list.length} of ${retailers.length} stores`;
  $("#storeTotal").textContent = retailers.length;
}

async function load() {
  try {
    retailers = await hydrateRetailers();
    render();
  } catch (e) {
    $("#storeGrid").innerHTML = `<div class="empty">Could not load stores.</div>`;
  }
}

$("#storeSearch").addEventListener("input", (e) => { query = e.target.value; render(); });
$$("#storeTabs .chip").forEach((b) =>
  b.addEventListener("click", () => {
    filter = b.dataset.f;
    $$("#storeTabs .chip").forEach((x) => x.classList.toggle("on", x === b));
    render();
  }));

function renderSubnav() {
  renderCategoryTiles($("#subNav"), "stores");
}
renderSubnav();

load();
