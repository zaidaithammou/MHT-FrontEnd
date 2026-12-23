import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { proxyToBackend, isAllowed } from "../functions/_backend.js";

let stored, sent, reply;
beforeEach(() => {
  stored = [];
  sent = [];
  reply = () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  globalThis.caches = { default: {
    match: async () => undefined,
    put: async (request) => stored.push(request.url),
  } };
  globalThis.fetch = async (url, init) => { sent.push({ url, init }); return reply(); };
});

const call = (path, headers = {}, env = {}) =>
  proxyToBackend(new Request("https://site.test" + path, { headers }), {}, { env, waitUntil() {} });

test("anonymous catalog reads are cached", async () => {
  await call("/api/v1/products");
  assert.equal(stored.length, 1);
});

test("signed-in, per-user and private responses are never cached", async () => {
  await call("/api/v1/products", { authorization: "Bearer x" });
  await call("/api/v1/builds/mine");
  await call("/api/v1/builds/abc");
  await call("/api/v1/me/discord");
  reply = () => new Response("{}", { headers: { "cache-control": "private, no-store" } });
  await call("/api/v1/products");
  assert.deepEqual(stored, []);
});

test("spoofed internal headers are dropped and the real IP is forwarded", async () => {
  const spoof = { "x-mht-client-ip": "9.9.9.9", "x-mht-proxy-key": "guess", "cf-connecting-ip": "1.2.3.4" };
  await call("/api/v1/stats", spoof);
  assert.equal(sent[0].init.headers.get("x-mht-client-ip"), null);
  assert.equal(sent[0].init.headers.get("x-mht-proxy-key"), null);
  await call("/api/v1/stats", spoof, { PROXY_SHARED_SECRET: "s3cret" });
  assert.equal(sent[1].init.headers.get("x-mht-client-ip"), "1.2.3.4");
  assert.equal(sent[1].init.headers.get("x-mht-proxy-key"), "s3cret");
});

test("only the needed writes are allowed", () => {
  assert.ok(isAllowed("/api/v1/me/notification-preferences", "PUT"));
  assert.ok(isAllowed("/api/v1/me/discord", "DELETE"));
  assert.ok(!isAllowed("/api/v1/admin/db-migrate", "POST"));
  assert.ok(!isAllowed("/api/v1/products", "DELETE"));
});

test("204 responses pass through", async () => {
  reply = () => new Response(null, { status: 204 });
  const res = await proxyToBackend(
    new Request("https://site.test/api/v1/me/discord", { method: "DELETE" }), {}, { env: {} });
  assert.equal(res.status, 204);
});
