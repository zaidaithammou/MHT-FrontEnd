/* /product?id=<id> - lightweight server-side enhancement.
 *
 * Fetches the product, its market comparison and price stats from the
 * backend and injects a unique <title>, meta description, canonical and
 * Product/AggregateOffer + BreadcrumbList JSON-LD into the initial HTML,
 * plus a <noscript> summary for non-JS clients. The rendered body is
 * unchanged - product.js dedupes the JSON-LD by element id.
 *
 * Returns the static asset untouched when the backend is unavailable.
 */
import {
  breadcrumbLd, canonicalLink, esc, injectBeforeHeadClose, ldScript,
  noindexMeta, replaceMetaDesc, replaceTitle, serveEnhanced,
} from "./_ssr.js";

const FRESH_H = 96; // keep in sync with common.js FRESH_H

async function fetchJson(backend, path) {
  const r = await fetch(`${backend}${path}`, {
    headers: { accept: "application/json" },
    // Never follow the backend Worker's catch-all 301 to the Pages
    // domain - a redirect here would loop back into this function.
    redirect: "manual",
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  if (r.status === 404) return { notFound: true };
  if (!r.ok) return { error: true };
  return { data: await r.json() };
}

function productLd(prod, comp, name) {
  const offers = [];
  const seen = new Set();
  const raw = (comp && comp.offers) || [];
  for (const o of raw) {
    const key = o.retailer_slug || o.retailer_name || String(o.listing_id);
    if (seen.has(key)) continue;
    seen.add(key);
    offers.push(o);
  }
  offers.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  const prices = offers.map((o) => Number(o.price))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (!prices.length) return null;
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    ...(prod.brand ? { brand: { "@type": "Brand", name: prod.brand } } : {}),
    ...((prod.identifiers && prod.identifiers.mpn)
      ? { mpn: String(prod.identifiers.mpn) } : {}),
    ...((prod.identifiers && (prod.identifiers.gtin || prod.identifiers.ean))
      ? { gtin: String(prod.identifiers.gtin || prod.identifiers.ean) } : {}),
    ...(prod.image_url ? { image: prod.image_url } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "MAD",
      lowPrice: low,
      highPrice: high,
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
  };
}

function noscriptBlock(prod, comp, stats) {
  const name = esc(prod.name || "Product");
  const offers = ((comp && comp.offers) || [])
    .filter((o) => o.price != null)
    .sort((a, b) => a.price - b.price);
  const best = offers[0];
  const price = best
    ? `${Number(best.price).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} ${best.currency || "MAD"} at ${esc(best.retailer_name || "a retailer")}`
    : "no current verified offers";
  const statBits = stats && stats.observation_count > 0
    ? `<p>Tracked ${stats.observation_count.toLocaleString("fr-MA")} times` +
      (stats.min_price != null
        ? `; price range ${Number(stats.min_price).toLocaleString("fr-MA")}–${Number(stats.max_price).toLocaleString("fr-MA")} MAD.`
        : ".")
    : "";
  const offerList = offers.length
    ? `<ul>${offers.map((o) =>
        `<li><a href="${esc(o.url)}" rel="noopener">${esc(o.retailer_name || "Retailer")}</a>: ${Number(o.price).toLocaleString("fr-MA", { maximumFractionDigits: 0 })} MAD</li>`).join("")}</ul>`
    : "";
  return (
    `<noscript><div class="wrap" style="padding:2rem 0">` +
    `<h1>${name}</h1>` +
    `<p>${name} - ${price}.${statBits}</p>` +
    offerList +
    `<p><a href="/search">Search MHT</a> for more hardware price comparisons.</p>` +
    `</div></noscript>`
  );
}

async function build(html, { url, origin, backend }) {
  const id = parseInt(url.searchParams.get("id") || "", 10);
  if (!Number.isInteger(id) || id <= 0) {
    // Invalid route param: keep it out of the index immediately.
    return injectBeforeHeadClose(html, noindexMeta());
  }

  let prod, comp, stats;
  try {
    const results = await Promise.all([
      fetchJson(backend, `/api/v1/products/${id}`),
      fetchJson(backend, `/api/v1/products/${id}/market-comparison?freshness_hours=${FRESH_H}`),
      fetchJson(backend, `/api/v1/products/${id}/price-stats?days=365`),
    ]);
    if (results.some((r) => r.error)) return null; // backend trouble: serve static
    prod = results[0].data;
    if (!prod) {
      return injectBeforeHeadClose(html, noindexMeta()); // deleted/unknown id
    }
    comp = results[1].data;
    stats = results[2].data;
  } catch {
    return null;
  }

  // Thin record check - identical rule to the sitemap eligibility and
  // product.js's client noindex: no fresh offers, no observations and
  // no specs means nothing substantive to index.
  const offerCount = ((comp && comp.offers) || []).length;
  const obsCount = (stats && stats.observation_count) || 0;
  const specCount = prod.specs && typeof prod.specs === "object"
    ? Object.keys(prod.specs).length : 0;
  const thin = !offerCount && !obsCount && !specCount;

  const name = prod.name || "Product";
  const nOffers = offerCount;
  const title = `${name} price in Morocco | compare across retailers | MHT`;
  const desc =
    `Compare live ${name} prices across ${nOffers || "Moroccan"} ` +
    `retailer${nOffers === 1 ? "" : "s"} in Morocco: lowest verified ` +
    `offer, price history and specifications on MHT.`;

  let out = replaceTitle(html, title);
  out = replaceMetaDesc(out, desc);
  out = injectBeforeHeadClose(out,
    (thin ? noindexMeta() + "\n" : "") +
    canonicalLink(origin, "/product", `?id=${id}`) + "\n" +
    ldScript("mht-breadcrumb-ld", breadcrumbLd(origin, [
      { name: "Home", path: "/" },
      { name, path: `/product?id=${id}` },
    ])));

  const pld = productLd(prod, comp, name);
  if (pld) {
    out = injectBeforeHeadClose(out, ldScript("mht-product-ld", pld));
  }
  out = out.replace("</main>", `${noscriptBlock(prod, comp, stats)}\n</main>`);
  return out;
}

export function onRequestGet(context) {
  return serveEnhanced(context, build);
}
