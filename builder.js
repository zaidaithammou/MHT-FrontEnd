/* MHT PC Parts Builder - slot-based picker (PCPartPicker style).
   Each component slot holds one product; "Add" opens a modal with
   live-priced candidates for that category. Build persists in
   localStorage ("mht_build"). */

const BUILD_KEY = "mht_build";
const BUILD_FRESH_H = 48;   // builder offers: verified in-stock within 48h
const PAGE = 24;
const MODAL_PAGE = 48;

/* Component slots - one per main build category. */
const SLOTS = [
  { cat: "cpu",      label: "CPU" },
  { cat: "mobo",     label: "Motherboard" },
  { cat: "gpu",      label: "Graphics Card" },
  { cat: "ram",      label: "Memory (RAM)" },
  { cat: "psu",      label: "Power Supply" },
  { cat: "case",     label: "Case" },
  { cat: "cooling",  label: "Cooling" },
  { cat: "nvme",     label: "NVMe SSD" },
  { cat: "ssd",      label: "SSD" },
  { cat: "hdd",      label: "HDD" },
  { cat: "monitor",  label: "Monitor" },
  { cat: "keyboard", label: "Keyboard" },
  { cat: "mouse",    label: "Mouse" },
  { cat: "headset",  label: "Headset" },
];

/* ---------------- state ---------------- */
let build = {};          // slot cat -> {deal fields..., qty, listing_id}
let activeSlot = null;
let modalList = [];
let modalOffset = 0;
let modalTotal = Infinity;
let modalQuery = "";
let modalLoading = false;
let modalContext = false;  // true when the picker is scoring vs a build
const offerCache = {};   // product_id -> offers[] (market-comparison)

/* ---- builder analysis state (compat / wattage / COD optimizer) ---- */
let compatReport = null;   // /builder/validate response
let optReport = null;      // /builder/optimize response
let priceMode = "auto";    // auto | single | split
let analysisTimer = null;

function save() {
  try { localStorage.setItem(BUILD_KEY, JSON.stringify(build)); } catch {}
}
function load() {
  try { build = JSON.parse(localStorage.getItem(BUILD_KEY) || "{}"); } catch { build = {}; }
  // keep only known slots
  for (const k of Object.keys(build)) if (!SLOTS.some((s) => s.cat === k)) delete build[k];
  // shareable URL wins over localStorage when present
  const shared = decodeBuildURL();
  if (shared && Object.keys(shared).length) {
    build = shared;
    save();
    history.replaceState(null, "", location.pathname);
  }
}

/* ---------------- slots ---------------- */
function slotCard(s) {
  const it = build[s.cat];
  if (!it) {
    return `<div class="b-slot is-empty" data-slot="${s.cat}">
      <div class="b-slot-top"><span class="b-slot-label">${esc(s.label)}</span><span class="b-slot-cat">${esc(catLabel(s.cat))}</span></div>
      <div class="b-slot-empty">
        <span class="b-slot-plus">+</span>
        <span>No part selected</span>
      </div>
      <button class="btn sm" data-addslot="${s.cat}"><span>Add part</span></button>
    </div>`;
  }
  const ini = esc(initials(it.brand || it.name));
  const img = it.image_url
    ? `<img src="${esc(it.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=ph>${ini}</span>'">`
    : `<span class="ph">${ini}</span>`;
  return `<div class="b-slot filled" data-slot="${s.cat}">
    <div class="b-slot-top"><span class="b-slot-label">${esc(s.label)}</span><span class="b-slot-cat">${esc(catLabel(it.category || s.cat))}</span><span class="b-flag" data-flag="${s.cat}"></span></div>
    <div class="b-slot-item">
      <div class="b-thumb">${img}</div>
      <div class="b-info">
        <div class="b-name" data-pid="${it.product_id}" title="${esc(it.name)}">${esc(it.name)}</div>
        <div class="b-meta"><span>${(it.store_slugs || []).length || ""} stores</span>${it.retailer_name ? `<span>· ${esc(it.retailer_name)}</span>` : ""}</div>
      </div>
    </div>
    <div class="b-offer"><select data-offersel="${s.cat}" aria-label="Choose retailer offer"><option>Loading offers…</option></select></div>
    <div class="b-slot-foot">
      <div class="b-qty">
        <button data-dec="${s.cat}" aria-label="Decrease quantity">−</button>
        <span>${it.qty}</span>
        <button data-inc="${s.cat}" aria-label="Increase quantity">+</button>
      </div>
      <div class="b-price">${it.price != null ? fmtShort(it.price * it.qty, it.currency) : "\u2014"}</div>
      <button class="b-swap" data-swap="${s.cat}">Change</button>
      <button class="b-rm" data-rm="${s.cat}" aria-label="Remove part">✕</button>
    </div>
  </div>`;
}

const catLabel = (c) => (catById(c) ? catById(c).label : (c ? String(c).replace(/_/g, " ") : "Part"));

function renderSlots() {
  const wrap = $("#bSlots");
  wrap.innerHTML = SLOTS.map(slotCard).join("");
  $$("[data-addslot]", wrap).forEach((b) =>
    b.addEventListener("click", () => openPicker(b.dataset.addslot)));
  $$("[data-offersel]", wrap).forEach((sel) => wireOfferSelect(sel));
  $$("[data-swap]", wrap).forEach((b) =>
    b.addEventListener("click", () => openPicker(b.dataset.swap)));
  $$("[data-inc]", wrap).forEach((b) => b.addEventListener("click", () => changeQty(b.dataset.inc, 1)));
  $$("[data-dec]", wrap).forEach((b) => b.addEventListener("click", () => changeQty(b.dataset.dec, -1)));
  $$("[data-rm]", wrap).forEach((b) => b.addEventListener("click", () => { delete build[b.dataset.rm]; renderAll(); }));
  $$(".b-name", wrap).forEach((el) =>
    el.addEventListener("click", () => openDrawer(+el.dataset.pid)));
  // clicking the empty area of a slot also opens the picker
  $$(".b-slot.is-empty", wrap).forEach((el) =>
    el.addEventListener("click", (e) => { if (!e.target.closest("button")) openPicker(el.dataset.slot); }));
}

/* ---------------- totals / list ---------------- */
function renderTotals() {
  const items = Object.values(build);
  const total = items.reduce((s, it) => s + (it.price || 0) * it.qty, 0);
  const count = items.reduce((s, it) => s + it.qty, 0);
  const filled = items.length;
  const ordered = SLOTS.map((s) => ({ cat: s.cat, it: build[s.cat] })).filter((x) => x.it);
  $("#bTotal").innerHTML = `${Math.round(total).toLocaleString("fr-MA")} <small>MAD</small>`;
  $("#bCount").textContent = filled
    ? `${filled}/${SLOTS.length} slots · ${count} item${count === 1 ? "" : "s"}` : "";
  $("#bClear").disabled = !filled;
  // summary list in the side panel
  const list = $("#bItems");
  if (!filled) {
    list.innerHTML = `<div class="empty">Your build is empty. Pick parts into the slots.</div>`;
  } else {
    list.innerHTML = ordered
      .map(({ cat, it }) => `
      <div class="b-item">
        <div class="b-item-info">
          <div class="b-item-name" data-pid="${it.product_id}">${esc(it.name)}</div>
          <div class="b-meta"><span class="b-cat">${esc(catLabel(it.category))}</span>${it.retailer_name ? `<span>· ${esc(it.retailer_name)}</span>` : ""}</div>
        </div>
        <div class="b-item-side">
          <div class="b-line">${it.price != null ? fmtShort(it.price * it.qty, it.currency) : "\u2014"}</div>
          <button class="b-rm" data-rm2="${cat}" aria-label="Remove">✕</button>
        </div>
      </div>`).join("");
    $$(".b-item-name", list).forEach((el) =>
      el.addEventListener("click", () => openDrawer(+el.dataset.pid)));
    $$("[data-rm2]", list).forEach((b) =>
      b.addEventListener("click", () => { delete build[b.dataset.rm2]; renderAll(); }));
  }
  save();
}

/* ---------------- per-slot offer selection ---------------- */
async function loadOffers(pid) {
  if (Array.isArray(offerCache[pid])) return offerCache[pid];
  const offers = await api(`/products/${pid}/market-comparison?freshness_hours=${FRESH_H}`)
    .then((c) => c.offers || [])
    .catch(() => []);
  offerCache[pid] = offers;
  return offers;
}

function fillOfferSelect(sel, cat) {
  const it = build[cat];
  const offers = offerCache[it.product_id];
  if (!it || !offers) return;
  if (!offers.length) {
    sel.innerHTML = `<option>No live offers</option>`;
    sel.disabled = true;
    return;
  }
  sel.disabled = false;
  sel.innerHTML = offers.map((o) => {
    const label = `${o.retailer_name}${o.price != null ? ` · ${fmtShort(o.price, o.currency)}` : ""}`;
    const selAttr = o.listing_id === it.listing_id || (!it.listing_id && o.is_cheapest) ? " selected" : "";
    return `<option value="${o.listing_id}"${selAttr}>${esc(label)}</option>`;
  }).join("");
}

async function wireOfferSelect(sel) {
  const cat = sel.dataset.offersel;
  const it = build[cat];
  if (!it) return;
  const offers = await loadOffers(it.product_id);
  // slot may have been cleared/changed while fetching
  if (!sel.isConnected || !build[cat] || build[cat].product_id !== it.product_id) return;
  fillOfferSelect(sel, cat);
  sel.addEventListener("change", () => {
    const o = offers.find((x) => x.listing_id === +sel.value);
    if (o) applyOffer(cat, o);
  });
  // ensure stored fields match the default (cheapest) offer
  const cur = offers.find((o) => o.listing_id === build[cat].listing_id)
    || offers.find((o) => o.is_cheapest) || offers[0];
  if (cur) applyOffer(cat, cur);
}

function applyOffer(cat, o) {
  const it = build[cat];
  if (!it || !o) return;
  it.listing_id = o.listing_id;
  it.price = o.price != null ? Number(o.price) : null;
  it.currency = o.currency || it.currency || "MAD";
  it.retailer_name = o.retailer_name;
  it.retailer_slug = o.retailer_slug;
  it.url = o.url;
  renderTotals();
}

function renderAll() {
  renderSlots(); renderTotals();
  scheduleAnalysis();
}

function changeQty(cat, delta) {
  const it = build[cat];
  if (!it) return;
  it.qty += delta;
  if (it.qty <= 0) delete build[cat];
  renderAll();
}

/* ---------------- picker modal ---------------- */
function openPicker(cat) {
  activeSlot = cat;
  const slot = SLOTS.find((s) => s.cat === cat);
  modalQuery = "";
  modalList = [];
  modalOffset = 0;
  $("#bModalCat").textContent = slot ? slot.label : "Part";
  $("#bModalTitle").textContent = `Select ${slot ? slot.label.toLowerCase() : "component"}`;
  $("#bModalSearch").value = "";
  $("#bModal").classList.add("on");
  $("#bModalScrim").classList.add("on");
  loadModal(false);
}
function closePicker() {
  $("#bModal").classList.remove("on");
  $("#bModalScrim").classList.remove("on");
  activeSlot = null;
}

async function loadModal(append = false) {
  if (modalLoading || !activeSlot) return;
  modalLoading = true;
  const offset = append ? modalOffset : 0;
  const list = $("#bModalList");
  if (!append) list.innerHTML = `<div class="skeleton" style="height:64px"></div>`.repeat(5);
  try {
    // Prefer /builder/parts - it annotates each candidate with live
    // compatibility vs the rest of the build. Fall back to /deals.
    const others = {};
    for (const [c, o] of Object.entries(build))
      if (c !== activeSlot && o.product_id) others[c] = o.product_id;
    modalContext = Object.keys(others).length > 0;
    const partsUrl = `/builder/parts?slot=${encodeURIComponent(activeSlot)}&limit=${MODAL_PAGE}&offset=${offset}` +
      (modalQuery ? "&q=" + encodeURIComponent(modalQuery) : "") +
      "&build=" + encodeURIComponent(JSON.stringify(others)) +
      `&freshness_hours=${BUILD_FRESH_H}`;
    let items;
    try {
      const r = await api(partsUrl);
      modalTotal = r.total ?? Infinity;
      items = (r.parts || []).map((p) => ({
        product_id: p.product_id, name: p.name, brand: p.brand,
        category: p.category || activeSlot, price: p.price == null ? null : Number(p.price),
        currency: "MAD", image_url: p.image_url,
        store_slugs: p.store_slugs, store_count: p.store_count,
        compat_errors: p.compat_errors, compat_warnings: p.compat_warnings,
        issues: p.issues,
      }));
    } catch (e) {
      let url = `/deals?limit=${MODAL_PAGE}&offset=${offset}&sort=relevance&freshness_hours=${FRESH_H}&cat=${encodeURIComponent(activeSlot)}`;
      if (modalQuery) url += "&q=" + encodeURIComponent(modalQuery);
      items = await api(url);
      modalTotal = Infinity;
    }
    modalList = append ? [...modalList, ...items] : items;
    modalOffset += items.length;
    list.innerHTML = modalList.length
      ? modalList.map(modalRow).join("")
      : `<div class="empty">No live offers in this category yet.</div>`;
    $("#bModalMoreRow").style.display = modalOffset < modalTotal ? "" : "none";
    $$("[data-issue-toggle]", list).forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const note = b.closest(".b-info").querySelector(".issue-note");
        if (!note) return;
        const open = note.hidden;
        note.hidden = !open;
        b.classList.toggle("open", open);
        b.setAttribute("aria-expanded", String(open));
      }));
    $$("[data-pick]", list).forEach((b) =>
      b.addEventListener("click", () => {
        const d = modalList.find((r) => r.product_id === +b.dataset.pick);
        if (d && activeSlot) {
          build[activeSlot] = {
            product_id: d.product_id, name: d.name, brand: d.brand,
            category: d.category || activeSlot, price: d.price,
            currency: d.currency, image_url: d.image_url,
            store_slugs: d.store_slugs,
            retailer_name: d.retailer_name, retailer_slug: d.retailer_slug,
            url: d.listing_url, listing_id: null,
            qty: build[activeSlot] ? build[activeSlot].qty : 1,
          };
          renderAll();
          closePicker();
        }
      }));
    $$(".b-name", list).forEach((el) =>
      el.addEventListener("click", () => openDrawer(+el.dataset.pid)));
  } catch (e) {
    if (!append) list.innerHTML = `<div class="empty">Could not load parts. Try again.</div>`;
    console.error(e);
  } finally { modalLoading = false; }
}

const CORE_CHECK_CATS = new Set(["cpu", "mobo", "gpu", "ram", "psu", "case", "cooling"]);

function modalRow(d) {
  const ini = esc(initials(d.brand || d.name));
  const img = d.image_url
    ? `<img src="${esc(d.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=ph>${ini}</span>'">`
    : `<span class="ph">${ini}</span>`;
  const stores = (d.store_slugs || []).length;
  const cur = build[activeSlot];
  const isSel = cur && cur.product_id === d.product_id;
  // Compatibility badge: click expands the plain-language explanation.
  // No links, no comparisons - just what to check before buying.
  const errs = d.compat_errors | 0, warns = d.compat_warnings | 0;
  const cat = d.category || activeSlot;
  const checked = modalContext && CORE_CHECK_CATS.has(cat);
  let badge = "";
  if (errs > 0) {
    badge = `<button type="button" class="compat-badge err" data-issue-toggle
      aria-expanded="false">✕ ${errs > 1 ? errs + " issues" : "incompatible"}</button>`;
  } else if (warns > 0) {
    badge = `<button type="button" class="compat-badge warn" data-issue-toggle
      aria-expanded="false">⚠ ${warns > 1 ? warns + " checks" : "verify"}</button>`;
  } else if (checked) {
    badge = `<span class="compat-badge ok" title="Checked against your build. No issues found">✓ ok</span>`;
  }
  const notes = (d.issues || []).length
    ? `<div class="issue-note" hidden>${d.issues.map((i) =>
        `<div class="issue-note-line ${esc(i.severity)}">${esc(i.message)}</div>`).join("")}</div>`
    : "";
  return `<div class="b-res">
    <div class="b-thumb">${img}</div>
    <div class="b-info">
      <div class="b-name" data-pid="${d.product_id}" title="${esc(d.name)}">${esc(d.name)}</div>
      <div class="b-meta">
        <span class="b-cat">${esc(catLabel(d.category))}</span>
        ${stores > 1 ? `<span class="b-stores">${stores} stores</span>` : ""}
        ${badge}
      </div>
      ${notes}
    </div>
    <div class="b-side">
      <div class="b-price">${d.price != null ? fmtShort(d.price, d.currency) : "\u2014"}</div>
      <button class="btn sm${isSel ? " ghost" : ""}" data-pick="${d.product_id}">${isSel ? "Selected ✓" : "Select"}</button>
    </div>
  </div>`;
}

/* ---------------- analysis: compat / wattage / optimizer ---------------- */
function selectionsPayload() {
  const out = {};
  for (const [cat, it] of Object.entries(build)) {
    if (it && it.product_id) out[cat] = { product_id: it.product_id, qty: it.qty || 1 };
  }
  return out;
}

function scheduleAnalysis() {
  clearTimeout(analysisTimer);
  analysisTimer = setTimeout(refreshAnalysis, 450);
}

async function refreshAnalysis() {
  const selections = selectionsPayload();
  if (!Object.keys(selections).length) {
    compatReport = null; optReport = null;
    $("#bAnalysis").hidden = true;
    $("#bPlan").hidden = true;
    paintFlags();
    return;
  }
  const body = JSON.stringify({ selections, freshness_hours: BUILD_FRESH_H });
  try {
    const [v, o] = await Promise.all([
      api("/builder/validate", { method: "POST", body }).catch(() => null),
      api("/builder/optimize", { method: "POST", body }).catch(() => null),
    ]);
    compatReport = v; optReport = o;
  } catch (e) { console.error(e); }
  paintAnalysis();
  paintFlags();
}

function paintAnalysis() {
  const hasBuild = Object.keys(build).length > 0;
  $("#bAnalysis").hidden = !hasBuild;
  $("#bPlan").hidden = !hasBuild || !optReport;
  if (!hasBuild) return;

  // --- wattage panel ---
  const watt = $("#bWatt");
  if (compatReport && compatReport.estimated_load_w != null) {
    const load = compatReport.estimated_load_w;
    const rec = compatReport.recommended_psu_w;
    const psu = compatReport.psu_wattage_w;
    const partial = compatReport.load_is_partial ? " (est.)" : "";
    let cls = "ok", txt = "";
    if (psu == null) { cls = "unk"; txt = "No PSU selected"; }
    else if (psu < load) { cls = "err"; txt = `PSU ${Math.round(psu)}W < load ~${Math.round(load)}W`; }
    else if (rec && psu < rec) { cls = "warn"; txt = `PSU ${Math.round(psu)}W is below ~${Math.round(rec)}W recommended`; }
    else { txt = `PSU ${Math.round(psu)}W ${compatReport.psu_efficiency || ""}, OK for ~${Math.round(load)}W load${partial}`; }
    watt.innerHTML = `<span class="watt-gauge ${cls}"></span>
      <span>~${Math.round(load)}W estimated draw${partial}</span>
      <span class="watt-note">${esc(txt)}</span>`;
  } else {
    watt.innerHTML = `<span class="watt-note">Add a CPU or GPU to estimate power draw.</span>`;
  }

  // --- issues list ---
  const issues = $("#bIssues");
  const list = compatReport ? compatReport.issues : [];
  if (!list.length) {
    issues.innerHTML = compatReport
      ? `<div class="issue ok">✓ No compatibility issues detected</div>` : "";
  } else {
    issues.innerHTML = list.slice(0, 6).map((i) =>
      `<div class="issue ${i.severity}"><b>${esc(slotLabel(i.slot))}:</b> ${esc(i.message)}</div>`
    ).join("") + (list.length > 6 ? `<div class="issue more">+${list.length - 6} more</div>` : "");
  }

  updatePlanUI();
}

const slotLabel = (cat) => (SLOTS.find((s) => s.cat === cat) || {}).label || cat;

function updatePlanUI() {
  if (!optReport) return;
  const body = $("#bPlanBody");
  const plans = [];
  if (priceMode === "auto" && optReport.cheapest_overall) {
    const pick = optReport.cheapest_overall === "single" ? optReport.best_single : optReport.split_plan;
    if (pick) plans.push({ tag: "Best price", plan: pick });
  }
  if (priceMode === "single" || priceMode === "auto") {
    if (optReport.best_single) plans.push({ tag: "Single store", plan: optReport.best_single });
  }
  if (priceMode === "split" || (priceMode === "auto" && optReport.split_plan)) {
    if (optReport.split_plan) plans.push({ tag: "Split stores", plan: optReport.split_plan });
  }
  // de-dupe identical plans
  const seen = new Set();
  const uniq = plans.filter((p) => {
    const k = p.plan.retailer_slug + p.plan.grand_total;
    if (seen.has(k)) return false; seen.add(k); return true;
  });
  body.innerHTML = uniq.length ? uniq.map(planCard).join("")
    : `<div class="empty">No live offers for the selected parts yet.</div>`;
  $$("#bPlanTabs .chip").forEach((b) =>
    b.classList.toggle("on", b.dataset.mode === priceMode));
  $$("#bPlanTabs .chip").forEach((b) =>
    b.onclick = () => { priceMode = b.dataset.mode; updatePlanUI(); });
}

function planCard({ tag, plan }) {
  const stores = new Set(plan.lines.map((l) => l.retailer_slug)).size;
  const ship = Number(plan.shipping_fee).toLocaleString("fr-MA");
  const lines = plan.lines.slice(0, 8).map((l) =>
    `<div class="plan-line"><span>${esc(slotLabel(l.slot))}</span>
     <span class="plan-store">${esc(l.retailer_name)}</span>
     <b>${fmtShort(l.line_total, "MAD")}</b></div>`).join("");
  const more = plan.lines.length > 8 ? `<div class="plan-line dim">+${plan.lines.length - 8} more parts</div>` : "";
  const missing = plan.missing_slots.length
    ? `<div class="plan-missing">Not stocked: ${plan.missing_slots.map(slotLabel).join(", ")}</div>` : "";
  return `<div class="plan-card${plan.complete ? "" : " partial"}">
    <div class="plan-head"><b>${esc(tag)}</b>
      <span class="plan-store">${esc(plan.retailer_name)}${stores > 1 ? ` · ${stores} stores` : ""}</span></div>
    ${lines}${more}${missing}
    <div class="plan-foot">
      <span>Parts ${fmtShort(plan.parts_total, "MAD")}</span>
      <span>Delivery ~${ship} MAD</span>
      <b>${fmtShort(plan.grand_total, "MAD")}</b>
    </div>
  </div>`;
}

/* ---- per-slot compat flags + value-swap suggestions ---- */
function paintFlags() {
  $$("[data-flag]").forEach((el) => {
    const cat = el.dataset.flag;
    const errs = (compatReport?.issues || []).filter(
      (i) => i.slot === cat && i.severity === "error");
    const warns = (compatReport?.issues || []).filter(
      (i) => i.slot === cat && i.severity === "warning");
    const flagBtn = (cls, msg) =>
      `<button type="button" class="flag ${cls}" data-goto-issues
        title="${esc(msg)}">${cls === "ok" ? "✓" : cls === "warn" ? "⚠" : "✕"}</button>`;
    el.innerHTML = errs.length
      ? flagBtn("err", errs[0].message)
      : warns.length
        ? flagBtn("warn", warns[0].message)
        : compatReport ? flagBtn("ok", "Compatible") : "";
  });
}

/* ---------------- share: URL + Markdown ---------------- */
function encodeBuildURL() {
  const pairs = Object.entries(build)
    .filter(([, it]) => it && it.product_id)
    .map(([cat, it]) => `${cat}:${it.product_id}${it.qty > 1 ? `x${it.qty}` : ""}`);
  return pairs.length ? `${location.origin}/builder?b=${encodeURIComponent(pairs.join(","))}` : "";
}

function decodeBuildURL() {
  const raw = new URLSearchParams(location.search).get("b");
  if (!raw) return null;
  const out = {};
  for (const pair of decodeURIComponent(raw).split(",")) {
    const m = pair.match(/^([a-z]+):(\d+)(?:x(\d+))?$/);
    if (!m) continue;
    const cat = m[1];
    if (!SLOTS.some((s) => s.cat === cat)) continue;
    out[cat] = { product_id: +m[2], qty: m[3] ? +m[3] : 1 };
  }
  return Object.keys(out).length ? out : null;
}

function buildMarkdown() {
  const lines = ["**My Moroccan PC build (MHT)**", ""];
  let total = 0;
  for (const s of SLOTS) {
    const it = build[s.cat];
    if (!it) continue;
    const price = it.price != null ? Number(it.price) * (it.qty || 1) : null;
    if (price) total += price;
    lines.push(`- **${s.label}:** ${it.name} at ${it.retailer_name || "?"}: ${price != null ? fmtShort(price, it.currency || "MAD") : "price n/a"}`);
  }
  lines.push("", `**Total: ~${Math.round(total).toLocaleString("fr-MA")} MAD** _(prices live-tracked at mht-7ac.pages.dev)_`);
  return lines.join("\n");
}

async function copyText(t, btn) {
  try { await navigator.clipboard.writeText(t); }
  catch {
    const ta = document.createElement("textarea");
    ta.value = t; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
  }
  const old = btn.innerHTML;
  btn.innerHTML = "<span>Copied ✓</span>";
  setTimeout(() => { btn.innerHTML = old; }, 1400);
}

/* ---------------- saved builds + price watch ---------------- */
let savedSlug = null;   // set when the build was saved server-side
let savedKey = null;    // the parts + strategy that savedSlug refers to

const buildKey = () => JSON.stringify([selectionsPayload(), priceMode === "single" ? "single" : "split"]);

async function hydrateFromSlug(slug) {
  const data = await api(`/builds/${slug}`).catch(() => null);
  if (!data || !data.slots) return false;
  savedSlug = data.share_slug;
  build = {};
  for (const [cat, sel] of Object.entries(data.slots)) {
    const pid = typeof sel === "object" ? sel.product_id : sel;
    const qty = (typeof sel === "object" && sel.qty) || 1;
    if (!SLOTS.some((s) => s.cat === cat) || !pid) continue;
    const [prod, comp] = await Promise.all([
      api(`/products/${pid}`).catch(() => null),
      api(`/products/${pid}/market-comparison?freshness_hours=${BUILD_FRESH_H}`).catch(() => null),
    ]);
    if (!prod) continue;
    const offers = (comp && comp.offers) || [];
    const best = offers.find((o) => o.is_cheapest) || offers[0];
    build[cat] = {
      product_id: pid, name: prod.name, brand: prod.brand,
      category: cat, price: best && best.price != null ? Number(best.price) : null,
      currency: (best && best.currency) || "MAD", image_url: prod.image_url,
      store_slugs: [...new Set(offers.map((o) => o.retailer_slug).filter(Boolean))],
      retailer_name: best ? best.retailer_name : null,
      retailer_slug: best ? best.retailer_slug : null,
      url: best ? best.url : null, listing_id: best ? best.listing_id : null,
      qty,
    };
  }
  renderAll();
  savedKey = buildKey();
  return Object.keys(build).length > 0;
}

async function ensureSaved() {
  if (!Object.keys(build).length) return null;
  const key = buildKey();
  if (savedSlug && savedKey === key) return savedSlug;
  const data = await api("/builds", {
    method: "POST",
    body: JSON.stringify({
      name: "My build",
      selections: selectionsPayload(),
      strategy: priceMode === "single" ? "single" : "split",
    }),
  });
  savedSlug = data.share_slug;
  savedKey = key;
  return savedSlug;
}

/* ---------------- wiring ---------------- */
$("#drawerClose").addEventListener("click", closeDrawer);
$("#scrim").addEventListener("click", closeDrawer);
let modalTimer = null;
$("#bModalSearch").addEventListener("input", (e) => {
  clearTimeout(modalTimer);
  const q = e.target.value.trim();
  modalTimer = setTimeout(() => { modalQuery = q; modalList = []; modalOffset = 0; loadModal(false); }, 300);
});
$("#bModalSearch").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { clearTimeout(modalTimer); modalQuery = e.target.value.trim(); modalList = []; modalOffset = 0; loadModal(false); }
});
$("#bModalMore").addEventListener("click", () => loadModal(true));
$("#bModalClose").addEventListener("click", closePicker);
$("#bModalScrim").addEventListener("click", closePicker);
$("#bClear").addEventListener("click", () => { build = {}; renderAll(); });
$("#bShareLink").addEventListener("click", (e) => {
  const url = encodeBuildURL();
  if (url) copyText(url, e.currentTarget); else e.currentTarget.innerHTML = "<span>Add parts first</span>";
});
$("#bShareMd").addEventListener("click", (e) => {
  if (Object.keys(build).length) copyText(buildMarkdown(), e.currentTarget);
  else e.currentTarget.innerHTML = "<span>Add parts first</span>";
});

/* ---- save / watch / auth wiring ---- */
function errorText(e, fallback) {
  if (e.status === 429) return "Too many attempts. Please wait a few minutes and try again";
  if (e.status >= 500) return "The service is temporarily unavailable. Please try again later";
  return fallback;
}

function flashBtn(btn, html, ms = 1600) {
  const old = btn.innerHTML;
  btn.innerHTML = html;
  setTimeout(() => { btn.innerHTML = old; }, ms);
}

$("#bSaveBuild").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!Object.keys(build).length) { flashBtn(btn, "<span>Add parts first</span>"); return; }
  try {
    const slug = await ensureSaved();
    const url = `${location.origin}/builder?s=${slug}`;
    await copyText(url, btn);
    flashBtn(btn, `<span>Saved ✓ ${esc(slug)}</span>`);
  } catch (err) {
    console.error(err);
    flashBtn(btn, `<span>${err.status === 429 ? "Too many saves, try later" : "Save failed"}</span>`);
  }
});

$("#bWatchBuild").addEventListener("click", async () => {
  if (!Object.keys(build).length) return;
  if (!getToken()) { openAuth(); return; }
  // Prefill target with the current optimal total when known.
  const cur = optReport && optReport.cheapest_overall;
  let total = null;
  if (optReport) {
    const plan = priceMode === "single"
      ? optReport.single_plans && optReport.single_plans[0]
      : optReport.split_plan;
    const p2 = plan && plan.complete ? plan : null;
    total = p2 ? Math.round(Number(p2.grand_total)) : null;
  }
  $("#bWatchTarget").value = total || "";
  $("#bWatchStrategy").value = priceMode === "single" ? "single" : "split";
  $("#bWatchErr").hidden = true;
  $("#bWatch").classList.add("on");
  $("#bWatchScrim").classList.add("on");
});

function openAuth() {
  $("#bAuthErr").hidden = true;
  $("#bAuth").classList.add("on");
  $("#bAuthScrim").classList.add("on");
  setTimeout(() => $("#bAuthEmail").focus(), 50);
}
function closeAuth() {
  $("#bAuth").classList.remove("on");
  $("#bAuthScrim").classList.remove("on");
}
function closeWatch() {
  $("#bWatch").classList.remove("on");
  $("#bWatchScrim").classList.remove("on");
}
$("#bAuthClose").addEventListener("click", closeAuth);
$("#bAuthScrim").addEventListener("click", closeAuth);
$("#bWatchClose").addEventListener("click", closeWatch);
$("#bWatchScrim").addEventListener("click", closeWatch);

async function authSubmit(mode) {
  const email = $("#bAuthEmail").value.trim();
  const password = $("#bAuthPass").value;
  const err = $("#bAuthErr");
  err.hidden = true;
  if (!email || !password) { err.textContent = "Email and password required"; err.hidden = false; return; }
  try {
    const data = await api(`/auth/${mode}`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(data.access_token);
    closeAuth();
    // Continue straight into the watch flow.
    $("#bWatchBuild").click();
  } catch (e) {
    let msg = "Invalid email or password";
    if (mode === "register") {
      if (e.status === 409) msg = "An account with this email already exists";
      else if (e.status === 422) msg = "Use a valid email and a password of at least 8 characters";
      else if (e.status === 403) msg = "This email address is reserved";
      else msg = "Could not create account";
    } else if (e.status === 401 && e.detail) msg = e.detail;
    err.textContent = errorText(e, msg);
    err.hidden = false;
  }
}
$("#bAuthLogin").addEventListener("click", () => authSubmit("login"));
$("#bAuthRegister").addEventListener("click", () => authSubmit("register"));
$("#bAuthPass").addEventListener("keydown", (e) => { if (e.key === "Enter") authSubmit("login"); });

$("#bWatchSave").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const target = parseFloat($("#bWatchTarget").value);
  const err = $("#bWatchErr");
  err.hidden = true;
  if (!target || target <= 0) { err.textContent = "Enter a target total in MAD"; err.hidden = false; return; }
  try {
    const slug = await ensureSaved();
    let discordFailed = false;
    // Optionally link Discord so the alert can DM the user.
    const discordId = ($("#bWatchDiscord").value || "").trim();
    if (discordId) {
      const status = await api("/me/discord").catch(() => null);
      const linked = status && status.discord_user_id === discordId;
      if (!linked) {
        await api("/me/discord", {
          method: "PUT",
          body: JSON.stringify({ discord_user_id: discordId }),
        }).catch(() => { discordFailed = true; });
      }
    }
    await api(`/builds/${slug}/watch`, {
      method: "POST",
      body: JSON.stringify({
        target_total: target,
        strategy: $("#bWatchStrategy").value,
      }),
    });
    if (discordFailed) {
      err.textContent = "Watch saved, but Discord could not be linked. Check the ID and try again";
      err.hidden = false;
    } else closeWatch();
    flashBtn(btn, "<span>Watching ✓</span>");
    flashBtn($("#bWatchBuild"), "<span>Watching ✓</span>");
  } catch (ex) {
    console.error(ex);
    if (ex.status === 401) { closeWatch(); openAuth(); return; }
    err.textContent = errorText(ex, "Could not save watch. Try again");
    err.hidden = false;
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeAuth(); closeWatch(); }
});
/* clicking a slot flag jumps to the explanation list in the cart panel */
document.addEventListener("click", (e) => {
  const f = e.target.closest("[data-goto-issues]");
  if (!f) return;
  const panel = $("#bAnalysis");
  if (panel && !panel.hidden) {
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    panel.classList.add("flash");
    setTimeout(() => panel.classList.remove("flash"), 1200);
  }
});

document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePicker(); closeDrawer(); } });

/* ---------------- boot ---------------- */
load();
(async () => {
  const slug = new URLSearchParams(location.search).get("s");
  if (slug) {
    const ok = await hydrateFromSlug(slug);  // renders on success
    if (!ok) { console.warn("saved build not found:", slug); renderAll(); }
  } else {
    renderAll();
  }
})();
