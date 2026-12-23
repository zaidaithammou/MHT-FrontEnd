/* MHT product detail page - /product?id=<id>
   The indexable counterpart of the homepage drawer: identity, specs,
   live cross-retailer offers, historical price stats and a price
   chart, all from the public /api/v1 read endpoints. */
const params = new URLSearchParams(location.search);
const productId = parseInt(params.get("id") || "", 10);
/* Hold ads until we know this is a real product page - ads.js runs
   after this file and checks the flag. */
window.__MHT_ADS_HOLD = true;
/* FRESH_H comes from common.js - redeclaring it is a SyntaxError. */
const fmtMAD = (n, cur) =>
  n == null ? "—" : Number(n).toLocaleString("fr-MA", { maximumFractionDigits: 0 }) + " " + (cur || "MAD");
const fmtDate = (iso) => {
  if (!iso) return "";
  const t = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z");
  return t.toLocaleDateString("fr-MA", { day: "numeric", month: "short", year: "numeric" });
};

function noindex() {
  const m = document.createElement("meta");
  m.name = "robots";
  m.content = "noindex,follow";
  document.head.appendChild(m);
}

function fail(msg) {
  window.__MHT_ADS_BLOCK = true; if (window.MHT_ADS) window.MHT_ADS.block();
  noindex();
  document.title = "Product not found | MHT";
  $("#prodName").textContent = "Product not found";
  $("#prodMedia").innerHTML = "";
  $("#prodOffers").innerHTML =
    `<div class="empty">${esc(msg)} <a href="/search">Search the catalogue</a> or <a href="/">browse deals</a>.</div>`;
  ["#prodStats", "#histBlock", "#specBlock", "#sideStats", "#sideCat", "#prodBest", "#prodFresh"]
    .forEach((s) => { const el = $(s); if (el) el.hidden = true; });
}

/* ---------------- SVG price chart ----------------
   Minimal inline sparkline: polyline + min/max labels. No library -
   the data is a single series of daily-ish observations. */
function priceChart(points) {
  const pts = (points || [])
    .filter((p) => p.price != null)
    .map((p) => ({ t: new Date(p.observed_at.endsWith("Z") || p.observed_at.includes("+") ? p.observed_at : p.observed_at + "Z").getTime(), v: Number(p.price) }))
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v))
    .sort((a, b) => a.t - b.t);
  if (pts.length < 2) return { svg: "", count: pts.length, min: pts[0]?.v, max: pts[0]?.v };
  const W = 720, H = 180, P = 8;
  const vs = pts.map((p) => p.v);
  const min = Math.min(...vs), max = Math.max(...vs);
  const span = max - min || 1;
  const xy = pts.map((p, i) => {
    const x = P + (i / (pts.length - 1)) * (W - 2 * P);
    const y = H - P - ((p.v - min) / span) * (H - 2 * P);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const svg = `<svg class="price-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history chart">
    <polyline points="${xy}" fill="none" stroke="var(--red)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${(W - P).toFixed(1)}" cy="${(H - P - ((pts[pts.length - 1].v - min) / span) * (H - 2 * P)).toFixed(1)}" r="4" fill="var(--red)"/>
  </svg>
  <div class="chart-axis"><span>${fmtDate(new Date(pts[0].t).toISOString())}</span><span>${fmtDate(new Date(pts[pts.length - 1].t).toISOString())}</span></div>`;
  return { svg, count: pts.length, min, max };
}

/* ---------------- page render ---------------- */
async function boot() {
  if (!Number.isInteger(productId) || productId <= 0) {
    fail("Missing or invalid product id.");
    return;
  }
  hydrateRetailers().catch(() => []);
  renderCategoryTiles($("#subNav"));

  let prod, comp, stats;
  try {
    [prod, comp, stats] = await Promise.all([
      api(`/products/${productId}`),
      api(`/products/${productId}/market-comparison?freshness_hours=${FRESH_H}`),
      api(`/products/${productId}/price-stats?days=365`).catch(() => null),
    ]);
  } catch (e) {
    console.error(e);
    fail("This product is not in the catalogue (anymore).");
    return;
  }

  const cat = detectCategory(prod);
  const brand = brandOf({ brand: prod.brand, name: prod.name });
  const name = prod.name || "Product";

  /* ---- head ---- */
  document.title = `${name} price in Morocco | compare across retailers | MHT`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    const n = (comp && comp.offers || []).length;
    metaDesc.content = `Compare live ${name} prices across ${n || "Moroccan"} retailer${n === 1 ? "" : "s"} in Morocco: lowest verified offer, price history and specifications on MHT.`;
  }

  const ini = initials(prod.brand || name);
  $("#prodMedia").innerHTML = prod.image_url
    ? `<img src="${esc(prod.image_url)}" alt="${esc(name)}" referrerpolicy="no-referrer">`
    : `<div class="ph">${esc(ini)}</div>`;
  $("#prodName").textContent = name;
  $("#prodBrand").textContent = [brand !== "Hardware" ? brand : null, prod.model].filter(Boolean).join(" · ");
  $("#prodCat").textContent = cat ? cat.label : "Product";

  /* breadcrumbs (visible + JSON-LD) */
  const crumbsEl = $("#crumbs");
  const catLabel = cat ? cat.label : "Catalogue";
  const catUrl = cat ? catHref(cat.id) : "/";
  crumbsEl.innerHTML =
    `<a href="/">Home</a><span>/</span><a href="${catUrl}">${esc(catLabel)}</a><span>/</span><span>${esc(name)}</span>`;
  if (!document.getElementById("mht-breadcrumb-ld")) {
    const ldCrumb = document.createElement("script");
    ldCrumb.type = "application/ld+json";
    ldCrumb.id = "mht-breadcrumb-ld";
    ldCrumb.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: location.origin + "/" },
        { "@type": "ListItem", position: 2, name: catLabel, item: location.origin + catUrl },
        { "@type": "ListItem", position: 3, name, item: location.href },
      ],
    });
    document.head.appendChild(ldCrumb);
  }

  /* ---- offers: one per retailer, cheapest first ---- */
  const rawOffers = (comp && comp.offers) || [];
  const bestByRetailer = new Map();
  for (const o of rawOffers.slice().sort(byPrice)) {
    const key = o.retailer_slug || o.retailer_name || String(o.listing_id);
    if (!bestByRetailer.has(key)) bestByRetailer.set(key, o);
  }
  const offers = [...bestByRetailer.values()].sort(byPrice);
  const best = cheapest(offers);
  const lastSeen = offers.map((o) => o.last_seen_at).filter(Boolean).sort().pop();

  if (best) {
    const spread = offers.length > 1
      ? ` · range ${fmtMAD(offers[0].price, offers[0].currency)}–${fmtMAD(offers[offers.length - 1].price, offers[offers.length - 1].currency)}`
      : "";
    $("#prodBest").hidden = false;
    $("#prodBest").innerHTML = `
      <span class="kicker">Lowest verified price</span>
      <div class="big">${fmtMAD(best.price, best.currency)} <small>at ${esc(best.retailer_name || "")}${spread}</small></div>
      <div class="at">${esc(AVAIL_LABEL[best.availability] || best.availability || "in stock")} · last checked ${timeAgo(best.last_seen_at)}</div>`;
  } else {
    $("#prodOffersNote").textContent =
      "No purchasable offers right now - out-of-stock or stale listings are hidden by design. Check back after the next scrape run.";
  }

  $("#prodOffers").innerHTML = offers.length ? offers.map((o) => {
    const inner = `
      <div class="rn">${storeBadge(o.retailer_slug)}<span class="rname">${esc(o.retailer_name || "Retailer")}</span>${availBadge(o.availability)}</div>
      <span class="ra">${o.last_seen_at ? "checked " + timeAgo(o.last_seen_at) : ""}</span>
      <span class="rp">${o.price != null ? fmtMAD(o.price, o.currency) : "—"}</span>`;
    return o.url
      ? `<a class="d-row${o === best ? " best" : ""}" href="${esc(o.url)}" target="_blank" rel="noopener">${inner}</a>`
      : `<div class="d-row${o === best ? " best" : ""}">${inner}</div>`;
  }).join("") : "";
  if (lastSeen) {
    $("#prodFresh").textContent = `Data refreshed ${timeAgo(lastSeen)} · offers shown only if seen within ${FRESH_H}h and in stock`;
  }

  /* ---- price stats strip ---- */
  if (stats && stats.observation_count > 0) {
    const cur = stats.currency || "MAD";
    const delta = stats.pct_change != null
      ? `<span class="ps-delta${Number(stats.pct_change) < 0 ? " down" : ""}">${Number(stats.pct_change) > 0 ? "+" : ""}${Number(stats.pct_change).toFixed(1)}%</span>` : "";
    $("#prodStats").hidden = false;
    $("#prodStats").innerHTML = [
      ["Tracked price", fmtMAD(stats.last_price ?? stats.min_price, cur)],
      ["Lowest seen", fmtMAD(stats.min_price, cur)],
      ["Highest seen", fmtMAD(stats.max_price, cur)],
      ["Average", fmtMAD(stats.avg_price, cur)],
      ["First recorded", fmtMAD(stats.first_price, cur) + (stats.first_observed_at ? ` · ${fmtDate(stats.first_observed_at)}` : "")],
      ["Change", stats.abs_change != null ? fmtMAD(Math.abs(stats.abs_change), cur) + " " + delta : "—"],
      ["Observations", stats.observation_count.toLocaleString("fr-MA")],
    ].map(([k, v]) => `<div class="ps"><span>${k}</span><b>${v}</b></div>`).join("");
  }

  /* ---- buyer interpretation: computed only from real stats ---- */
  if (stats && stats.observation_count > 0) {
    const insights = [];
    const avg = Number(stats.avg_price);
    const bp = best ? Number(best.price) : NaN;
    if (Number.isFinite(bp) && avg > 0) {
      const diff = ((bp - avg) / avg) * 100;
      insights.push(
        `The lowest verified offer is <b>${Math.abs(diff).toFixed(0)}% ` +
        `${diff < 0 ? "below" : "above"}</b> the average recorded price.`);
    }
    const mn = Number(stats.min_price);
    if (Number.isFinite(bp) && mn > 0 && bp <= mn * 1.02) {
      insights.push("It is at or within 2% of the lowest price recorded in the tracked 365-day window.");
    }
    if (offers.length > 1) {
      const hi = Number(offers[offers.length - 1].price);
      if (Number.isFinite(hi) && hi > bp) {
        insights.push(
          `Retailer prices differ by <b>${(((hi - bp) / bp) * 100).toFixed(0)}%</b> ` +
          `- comparing stores can save about ${fmtMAD(hi - bp, best.currency)}.`);
      }
    }
    insights.push(
      `Based on ${stats.observation_count.toLocaleString("fr-MA")} price observations ` +
      `over the last 365 days${stats.first_observed_at ? ` (since ${fmtDate(stats.first_observed_at)})` : ""}. ` +
      `The average is per-observation across all retailers, not time-weighted; ` +
      `historical lows are not necessarily still available.`);
    const ins = $("#prodInsight");
    if (ins) {
      ins.innerHTML = insights.map((s) => `• ${s}`).join("<br>");
      ins.hidden = false;
    }
  }

  /* ---- price history chart: switchable per retailer ----
     One history series exists per listing; the offers list already
     carries one offer per retailer, so the picker just refetches that
     retailer's series. Fetched series are cached for the page lifetime. */
  const histOffers = offers.filter((o) => o.listing_id);
  const histSel = $("#histRetailer");
  if (histOffers.length && histSel) {
    $("#histBlock").hidden = false;
    histSel.innerHTML = histOffers.map((o) =>
      `<option value="${o.listing_id}"${o === best ? " selected" : ""}>${esc(o.retailer_name || "Retailer")}</option>`).join("");
    const histCache = new Map();   // listing_id -> points[] | null
    const drawHist = async (listingId) => {
      const o = histOffers.find((x) => String(x.listing_id) === String(listingId)) || {};
      const who = o.retailer_name || "this retailer";
      $("#histChart").innerHTML = `<div class="skeleton"></div><div class="skeleton"></div>`;
      if (!histCache.has(listingId)) {
        histCache.set(listingId, await api(`/listings/${listingId}/price-history?days=180`).catch(() => null));
      }
      const pts = histCache.get(listingId);
      const chart = priceChart(pts || []);
      if (chart.count >= 2) {
        $("#histChart").innerHTML = chart.svg +
          `<div class="chart-legend"><span>Low ${fmtMAD(chart.min, o.currency)}</span><span>High ${fmtMAD(chart.max, o.currency)}</span></div>`;
        $("#histNote").textContent =
          `${chart.count} price observations for ${who} over the last 180 days.`;
      } else {
        $("#histChart").innerHTML = "";
        $("#histNote").textContent = pts === null
          ? "Price history is temporarily unavailable - try again later."
          : `Not enough price history yet for ${who} - fewer than two recorded observations. History builds with every scrape run.`;
      }
    };
    histSel.addEventListener("change", () => drawHist(histSel.value));
    drawHist(histSel.value);
  }

  /* ---- specs ---- */
  const rows = specRows(prod);
  // Thin record - identical rule to the sitemap eligibility and the
  // SSR function: no offers, no observations and no specs dict means
  // nothing substantive to index.
  const specCount = prod.specs && typeof prod.specs === "object"
    ? Object.keys(prod.specs).length : 0;
  if (!offers.length && !(stats && stats.observation_count > 0) && !specCount) {
    noindex();
  }
  if (rows.length) {
    $("#specBlock").hidden = false;
    $("#prodSpecs").innerHTML = `<dl>${rows.map((r) =>
      `<div class="srow"><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join("")}</dl>`;
  }

  /* ---- side cards ---- */
  if (cat) {
    const g = catGuide(cat.id);
    $("#sideCat").innerHTML = `
      <span class="kicker">Category</span>
      <a class="side-link" href="${catHref(cat.id)}">${esc(cat.label)} prices in Morocco →</a>
      ${g ? `<a class="side-link" href="${esc((g.guide || {}).href || "#")}">${esc((g.guide || {}).label || "Buying guide")} →</a>` : ""}`;
  }
  if (stats && stats.observation_count > 0) {
    $("#sideStats").innerHTML = `
      <span class="kicker">MHT price intelligence</span>
      <p class="side-txt">This product has been observed <b>${stats.observation_count.toLocaleString("fr-MA")} times</b> across Moroccan retailers${stats.first_observed_at ? ` since ${fmtDate(stats.first_observed_at)}` : ""}. Prices shown are the cheapest <b>verified in-stock</b> offers, refreshed by automated scrapes - never estimated or fabricated.</p>`;
  }

  /* ---- JSON-LD: Product + AggregateOffer (skipped when the Pages
     Function already injected the same markup server-side) ---- */
  if (offers.length && !document.getElementById("mht-product-ld")) {
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.id = "mht-product-ld";
    const prices = offers.map((o) => Number(o.price)).filter((n) => Number.isFinite(n) && n > 0);
    const low = prices.length ? Math.min(...prices) : null;
    const high = prices.length ? Math.max(...prices) : null;
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name,
      ...(prod.brand ? { brand: { "@type": "Brand", name: brand } } : {}),
      ...((prod.identifiers && prod.identifiers.mpn)
        ? { mpn: String(prod.identifiers.mpn) } : {}),
      ...((prod.identifiers && (prod.identifiers.gtin || prod.identifiers.ean))
        ? { gtin: String(prod.identifiers.gtin || prod.identifiers.ean) } : {}),
      ...(prod.image_url ? { image: prod.image_url } : {}),
      ...(cat ? { category: cat.label } : {}),
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "MAD",
        ...(low != null ? { lowPrice: low } : {}),
        ...(high != null ? { highPrice: high } : {}),
        offerCount: offers.length,
        offers: offers.filter((o) => o.url && o.price != null).map((o) => ({
          "@type": "Offer",
          price: Number(o.price),
          priceCurrency: o.currency || "MAD",
          availability: o.availability === "in_stock"
            ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: o.url,
          seller: { "@type": "Organization", name: o.retailer_name || "Retailer" },
        })),
      },
    });
    document.head.appendChild(ld);
  }

  if (window.MHT_ADS) window.MHT_ADS.release();
  if (window.MHT_SEO) MHT_SEO.apply();
}

renderCategoryTiles($("#subNav"));
boot().catch((e) => { console.error(e); fail("Could not load this product."); });
