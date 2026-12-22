/* /retailer?s=<slug> - lightweight server-side enhancement.
 * Injects per-store title/description/canonical/BreadcrumbList JSON-LD
 * and a <noscript> identity block into the initial HTML. Body stays
 * client-rendered; retailer.js dedupes JSON-LD by element id.
 */
import {
  breadcrumbLd, canonicalLink, esc, injectBeforeHeadClose, ldScript,
  noindexMeta, replaceMetaDesc, replaceTitle, serveEnhanced,
} from "./_ssr.js";

async function build(html, { url, origin, backend }) {
  const slug = (url.searchParams.get("s") || "").trim().toLowerCase();
  if (!slug) {
    return injectBeforeHeadClose(html, noindexMeta());
  }

  let retailer;
  try {
    const r = await fetch(
      `${backend}/api/v1/retailers/${encodeURIComponent(slug)}`,
      {
        headers: { accept: "application/json" },
        redirect: "manual",
        cf: { cacheTtl: 300, cacheEverything: true },
      },
    );
    if (r.status === 404) {
      return injectBeforeHeadClose(html, noindexMeta());
    }
    if (!r.ok) return null;
    retailer = await r.json();
  } catch {
    return null;
  }

  const name = retailer.name || slug;
  const count = retailer.listing_count || 0;
  const title = `${name} hardware prices in Morocco | tracked by MHT`;
  const desc =
    `${name}: ${count} hardware listings tracked by MHT. Compare live ` +
    `prices, see price history and find the cheapest verified offers ` +
    `in Morocco.`;

  let out = replaceTitle(html, title);
  out = replaceMetaDesc(out, desc);
  out = injectBeforeHeadClose(out,
    canonicalLink(origin, "/retailer", `?s=${encodeURIComponent(slug)}`) + "\n" +
    ldScript("mht-breadcrumb-ld", breadcrumbLd(origin, [
      { name: "Home", path: "/" },
      { name: "Stores", path: "/stores" },
      { name, path: `/retailer?s=${encodeURIComponent(slug)}` },
    ])));

  const website = retailer.website
    ? ` <a href="${esc(retailer.website)}" rel="noopener">${esc(retailer.website)}</a>.`
    : ".";
  out = out.replace("</main>",
    `<noscript><div class="wrap" style="padding:2rem 0">` +
    `<h1>${esc(name)}</h1>` +
    `<p>MHT tracks ${count.toLocaleString("fr-MA")} hardware listings ` +
    `from ${esc(name)} across Morocco.${website}</p>` +
    `<p><a href="/stores">All tracked stores</a></p>` +
    `</div></noscript>\n</main>`);
  return out;
}

export function onRequestGet(context) {
  return serveEnhanced(context, build);
}
