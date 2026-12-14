/* MHT - All Stores directory. Consumes /api/v1 public endpoints only. */
const API = "/api/v1";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const KIND_LABEL = { retailer: "Retailer", marketplace: "Marketplace", second_hand: "Second-hand" };
const statusLabel = (s) => (s === "verified" ? "available" : "coming soon");
const statusClass = (s) => (s === "verified" ? "verified" : "soon");

function initials(name) {
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function storeCard(r, i) {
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
      <div><div class="nm">${esc(r.name)}</div>
      <div class="kind">${KIND_LABEL[r.kind] || esc(r.kind)}</div></div>
      <span class="status ${statusClass(shown)}">${statusLabel(shown)}</span>
    </div>
    <div class="meta">${count}${site}</div>
  </article>`;
}

let retailers = [];
let filter = "all";
let query = "";

function render() {
  const q = query.trim().toLowerCase();
  const list = retailers.filter((r) => {
    if (q && !r.name.toLowerCase().includes(q)) return false;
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
    retailers = await (await fetch(API + "/retailers")).json();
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
