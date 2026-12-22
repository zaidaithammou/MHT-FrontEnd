/* Shared helpers for lightweight server-side head injection.
 *
 * The storefront is client-rendered; these functions let crawlers and
 * non-JS clients see a unique <title>, meta description, canonical and
 * JSON-LD in the *initial* HTML response for the highest-value routes
 * (product, retailer, category). The visible body stays client-rendered
 * - nothing is duplicated between initial and rendered HTML.
 *
 * Every builder returns null when the backend is unreachable so the
 * static asset is served untouched (and not edge-cached in a degraded
 * state). Successful injections are cached briefly at the edge.
 */
import { BACKEND } from "./_backend.js";

export function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* JSON-LD safe for inline <script>: escape "<" so a product name can
 * never break out of the script element. */
export function ldjson(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

export function replaceTitle(html, title) {
  return html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
}

export function replaceMetaDesc(html, desc) {
  return html.replace(
    /(<meta name="description" content=")[^"]*(")/,
    `$1${esc(desc)}$2`,
  );
}

export function injectBeforeHeadClose(html, snippet) {
  return html.replace("</head>", `${snippet}\n</head>`);
}

export function canonicalLink(origin, path, search) {
  const href = `${origin}${path}${search || ""}`;
  return (
    `<link rel="canonical" href="${esc(href)}">\n` +
    `<meta property="og:url" content="${esc(href)}">`
  );
}

export function noindexMeta() {
  return '<meta name="robots" content="noindex,follow">';
}

export function breadcrumbLd(origin, items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${origin}${it.path}`,
    })),
  };
}

export function ldScript(id, obj) {
  return (
    `<script type="application/ld+json" id="${id}">${ldjson(obj)}</script>`
  );
}

/* Serve the static asset, let `build(html, ctx)` optionally transform
 * it, and edge-cache only successful builds. `ctx` = { url, origin,
 * params }. build must return html string or null. */
export async function serveEnhanced(context, build) {
  const cache = caches.default;
  const hit = await cache.match(context.request);
  if (hit) return hit;

  const res = await context.next();
  if (!res || !res.ok) return res;
  const html = await res.text();
  const url = new URL(context.request.url);
  const out = await build(html, {
    url,
    origin: url.origin,
    // MHT_BACKEND_URL lets local/staging runs point at a dev backend;
    // production always uses the default upstream.
    backend: context.env?.MHT_BACKEND_URL || BACKEND,
  });
  if (out == null) {
    return new Response(html, {
      status: res.status,
      headers: res.headers,
    });
  }
  // build may short-circuit with a full Response (e.g. a redirect).
  if (out instanceof Response) {
    context.waitUntil(cache.put(context.request, out.clone()));
    return out;
  }

  const headers = new Headers(res.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=900");
  const enhanced = new Response(out, { status: res.status, headers });
  context.waitUntil(cache.put(context.request, enhanced.clone()));
  return enhanced;
}
