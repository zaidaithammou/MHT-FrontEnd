/* Shared upstream proxy for Pages Functions.
 *
 * The SillyDev backend speaks plain HTTP on a raw IP:port allocation -
 * browsers can't call it directly (mixed content), so Pages Functions
 * fetch it server-side. Only the public catalog surface is proxied;
 * auth, admin, user and internal routes are refused here as a second
 * layer of defence (the backend enforces auth itself regardless).
 * NOTE: this file lives in the frontend repo - `functions/` sits at the
 * Pages project root alongside the static files.
 */

export const BACKEND = "https://mht-api.zaid-aithammou.workers.dev";

// Read-only catalog prefixes the storefront actually uses. A path matches
// when it equals a prefix or sits below it (e.g. /api/v1/products/12/listings).
const READ_PREFIXES = [
  "/api/v1/health",
  "/api/v1/stats",
  "/api/v1/categories",
  "/api/v1/deals",
  "/api/v1/observations",
  "/api/v1/sources",
  "/api/v1/retailers",
  "/api/v1/products",
  "/api/v1/listings",
  "/api/v1/builder",
  "/api/v1/builds",
  "/api/v1/auth",
  "/api/v1/me",
];

// The only write endpoints exposed: builder compute calls, build
// save/watch and user login/register.
const WRITE_PATHS = new Set([
  "/api/v1/builder/validate",
  "/api/v1/builder/optimize",
  "/api/v1/builds",
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/token/refresh",
  "/api/v1/me/discord",
]);

const PUT_PATHS = new Set([
  "/api/v1/me/discord",
  "/api/v1/me/notification-preferences",
]);

// /api/v1/builds/<slug>/watch accepts POST (set target) and DELETE (unwatch).
const BUILD_WATCH_RE = /^\/api\/v1\/builds\/[^/]+\/watch$/;

const PASSTHROUGH_HEADERS = [
  "content-type",
  "cache-control",
  "etag",
  "last-modified",
  // Edge-cache observability: lets clients/tests distinguish HIT/MISS.
  "age",
  "cf-cache-status",
];

// Public catalog GETs that can safely cache at Cloudflare's edge.
// User-specific routes (/me, /auth/token/refresh) and computed endpoints
// (builder validate/optimize) are excluded.
const CACHEABLE_PREFIXES = [
  "/api/v1/health",
  "/api/v1/stats",
  "/api/v1/categories",
  "/api/v1/deals",
  "/api/v1/observations",
  "/api/v1/sources",
  "/api/v1/retailers",
  "/api/v1/products",
  "/api/v1/listings",
  "/api/v1/builder/parts",
];

// /api/v1/builds is deliberately not cacheable: it holds per-user watch state.
function isCacheable(path, method, headers) {
  if (method !== "GET") return false;
  // A response to a signed-in request must never be shared with anyone else.
  if (headers.has("authorization") || headers.has("cookie")) return false;
  // Never cache user-specific or auth routes
  if (path.startsWith("/api/v1/me") || path.startsWith("/api/v1/auth")) return false;
  // Don't cache builder compute (validate/optimize) - results are build-specific
  if (path.startsWith("/api/v1/builder/validate") || path.startsWith("/api/v1/builder/optimize")) return false;
  return CACHEABLE_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
}

// Fresh/stale windows in seconds per route. Within `fresh` the edge entry is
// served as-is. Between `fresh` and `stale` it is served immediately while a
// background refresh replaces it (stale-while-revalidate). Past `stale` the
// entry is treated as a miss and fetched synchronously.
const ROUTE_TTLS = [
  ["/api/v1/health", 30, 30],
  ["/api/v1/deals", 900, 3600],
  ["/api/v1/stats", 300, 1800],
  // Product/listing reads (detail, market-comparison, price-history,
  // price-stats) only change when a scrape writes - hours, not minutes.
  // Longer windows cut upstream Worker hits (and cold-start exposure)
  // per the 2026-12 stress test; stale-while-revalidate still refreshes
  // ~15 min after the fresh window on first hit.
  ["/api/v1/products", 900, 21600],
  ["/api/v1/listings", 900, 21600],
];
const DEFAULT_TTL = { fresh: 300, stale: 1800 };

function ttlFor(path) {
  for (const [prefix, fresh, stale] of ROUTE_TTLS) {
    if (path === prefix || path.startsWith(prefix + "/")) {
      return { fresh, stale };
    }
  }
  return DEFAULT_TTL;
}

export function isAllowed(path, method) {
  if (method === "GET" || method === "HEAD") {
    return READ_PREFIXES.some((p) => path === p || path.startsWith(p + "/"));
  }
  if (method === "POST") {
    return WRITE_PATHS.has(path) || BUILD_WATCH_RE.test(path);
  }
  if (method === "DELETE") {
    return path === "/api/v1/me/discord" || BUILD_WATCH_RE.test(path);
  }
  if (method === "PUT") {
    return PUT_PATHS.has(path);
  }
  return false;
}

export async function proxyToBackend(request, { path, method } = {}, ctx) {
  const url = new URL(request.url);
  const target = path ?? url.pathname;
  const m = method ?? request.method.toUpperCase();

  if (!isAllowed(target, m)) {
    return new Response("Not found", { status: 404 });
  }

  // Edge-cache public catalog GETs at Cloudflare. The cf.cacheEverything
  // subrequest flag is ignored for Pages Functions (responses go out
  // no-store), so we use the Cache API explicitly: repeat queries are
  // answered at the edge in ~ms and SillyDev only sees one hit per
  // query combo per PoP per TTL window. Entries carry x-mht-fetched-at so
  // we can distinguish fresh hits from stale ones and revalidate in the
  // background via ctx.waitUntil.
  const cacheable = isCacheable(target, m, request.headers);
  const env = ctx?.env;
  const cache = cacheable ? caches.default : null;
  const ttl = cacheable ? ttlFor(target) : null;
  if (cache) {
    const hit = await cache.match(request);
    if (hit) {
      const fetchedAt = Number(hit.headers.get("x-mht-fetched-at") || 0);
      const age = fetchedAt ? (Date.now() - fetchedAt) / 1000 : 0;
      if (!fetchedAt || age < ttl.fresh) return hit;
      if (age < ttl.stale && ctx && ctx.waitUntil) {
        // Stale entry: serve it now, refresh once in the background.
        // A short-lived marker key dedupes concurrent refreshes per PoP.
        const sep = url.search ? "&" : "?";
        const markerUrl = url.origin + url.pathname + url.search + sep + "__mht_refresh=1";
        const marker = new Request(markerUrl);
        const refreshing = await cache.match(marker).catch(() => null);
        if (!refreshing) {
          try {
            await cache.put(
              marker,
              new Response("1", { headers: { "cache-control": "public, max-age=60" } })
            );
          } catch {
            /* marker is best-effort */
          }
          ctx.waitUntil(
            fetchAndStore(request, target, m, cache, env).catch(() => {})
          );
        }
        return hit;
      }
      // Past the stale window: fall through and fetch synchronously.
    }
  }

  return fetchAndStore(request, target, m, cache, env);
}

// Transient upstream failures (Worker cold start, dropped connection, a 502
// from the edge) are worth another try: GET/HEAD are safe to replay and the
// two builder compute POSTs are stateless calculations. Everything else gets
// a single attempt, so a write can never be applied twice.
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 600;
const RETRY_STATUS = new Set([500, 502, 503, 504]);
const RETRY_POST_PATHS = new Set([
  "/api/v1/builder/validate",
  "/api/v1/builder/optimize",
]);

function isRetryable(target, m) {
  if (m === "GET" || m === "HEAD") return true;
  return m === "POST" && RETRY_POST_PATHS.has(target);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Returns the upstream response, or null when every attempt failed (network
// error, or a 5xx on the final attempt). Retries wait 600ms x attempt number.
async function fetchUpstream(url, init, target, m) {
  const attempts = isRetryable(target, m) ? RETRY_ATTEMPTS : 1;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let upstream = null;
    try {
      upstream = await fetch(url, init);
    } catch {
      upstream = null;
    }
    if (upstream && !RETRY_STATUS.has(upstream.status)) return upstream;
    // This attempt failed: release the socket before trying again.
    if (upstream && upstream.body) {
      try {
        await upstream.body.cancel();
      } catch {
        /* body already consumed or cancelled */
      }
    }
    if (attempt < attempts) await sleep(RETRY_DELAY_MS * attempt);
  }
  return null;
}

// Fetch the upstream backend and, for cacheable GETs, buffer the body once
// so the same bytes go to the client and into the edge cache. The stored
// copy gets a long max-age (the stale ceiling) plus a fetch timestamp;
// freshness is enforced by ttlFor() above, not by the browser.
// Headers only this proxy (or the backend itself) may set. Anything a browser
// sends under these names is dropped.
const INTERNAL_HEADERS = [
  "x-mht-proxy-key",
  "x-mht-client-ip",
  "x-mht-swr",
  "x-admin-bootstrap",
  "x-integration-key",
];

function upstreamHeaders(request, env) {
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  for (const h of INTERNAL_HEADERS) headers.delete(h);
  // The backend only sees Cloudflare's shared egress address. With the shared
  // secret it can trust the visitor address we forward, for rate limiting.
  const ip = request.headers.get("cf-connecting-ip");
  if (env?.PROXY_SHARED_SECRET && ip) {
    headers.set("x-mht-proxy-key", env.PROXY_SHARED_SECRET);
    headers.set("x-mht-client-ip", ip);
  }
  return headers;
}

async function fetchAndStore(request, target, m, cache, env) {
  const url = new URL(request.url);

  const headers = upstreamHeaders(request, env);

  const init = { method: m, headers, redirect: "manual" };
  if (m === "POST" || m === "PUT" || m === "PATCH") {
    init.body = await request.arrayBuffer();
  }

  const upstream = await fetchUpstream(BACKEND + target + url.search, init, target, m);
  if (!upstream) {
    return new Response("Bad gateway", { status: 502 });
  }

  const out = new Headers();
  for (const h of PASSTHROUGH_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }

  const isPrivate = /private|no-store/i.test(upstream.headers.get("cache-control") || "");
  if (!cache || upstream.status !== 200 || isPrivate) {
    return new Response(upstream.body, {
      status: upstream.status,
      headers: out,
    });
  }

  // Buffer once so the same body can go to the client and into the
  // edge cache. Catalog payloads are small (largest ~100KB).
  const body = await upstream.arrayBuffer();
  const fetchedAt = Date.now();
  out.set("x-mht-fetched-at", String(fetchedAt));
  const clientResp = new Response(body, { status: 200, headers: out });

  const storeHeaders = new Headers(out);
  storeHeaders.set("cache-control", "public, max-age=86400");
  storeHeaders.delete("age");
  storeHeaders.delete("cf-cache-status");
  const storable = new Response(body, { status: 200, headers: storeHeaders });
  // put() is best-effort; a cache failure must never break the response.
  try {
    await cache.put(request, storable);
  } catch {
    /* edge cache unavailable - serve anyway */
  }
  return clientResp;
}
