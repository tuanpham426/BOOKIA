import test from "node:test";
import assert from "node:assert/strict";
import { normalizeUrl, request } from "../src/services/transport.js";
const base = "http://192.0.2.1:8080";
test("LAN / ports / HTTPS URL validation", () => {
  assert.equal(normalizeUrl(base + "/"), base);
  assert.equal(
    normalizeUrl("https://example.ngrok-free.app"),
    "https://example.ngrok-free.app",
  );
  for (const u of [
    "ftp://a",
    "http://user:secret@a",
    "http://a?q=1",
    "not-url",
  ])
    assert.throws(() => normalizeUrl(u));
});
test("JSON list and 204 deletion responses", async () => {
  globalThis.fetch = async () =>
    new Response('{"content":[],"totalPages":0}', { status: 200 });
  assert.deepEqual(await request(base, "/api/books"), {
    content: [],
    totalPages: 0,
  });
  globalThis.fetch = async () => new Response(null, { status: 204 });
  assert.equal(
    await request(base, "/api/books/1", { method: "DELETE" }),
    undefined,
  );
});
test("HTTP error status and validation details", async () => {
  for (const status of [400, 401, 403, 404, 500]) {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          message: "Test error",
          validationErrors: { title: "Tên trống" },
        }),
        { status },
      );
    await assert.rejects(
      request(base, "/api/books"),
      new RegExp(`HTTP ${status}: Test error.*Tên trống`),
    );
  }
});
test("Invalid JSON / ngrok HTML", async () => {
  globalThis.fetch = async () => new Response("<html>ngrok page</html>");
  await assert.rejects(request(base, "/api/books"), /không phải JSON/);
});
test("Unavailable host / incorrect IP or port", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(request(base, "/api/books"), /firewall, CORS/);
});
test("Timeout aborts the fetch", async () => {
  globalThis.fetch = async (_url, { signal }) =>
    new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      }),
    );
  await assert.rejects(
    request(base, "/api/books", { timeout: 10 }),
    /Quá thời gian/,
  );
});
test("Cancellation when switching servers", async () => {
  globalThis.fetch = async (_url, { signal }) =>
    new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      }),
    );
  const c = new AbortController();
  const pending = request(base, "/api/books", { signal: c.signal });
  c.abort(new Error("Switched server"));
  await assert.rejects(pending, /Switched server/);
});
test("HTTPS mixed content blocked", async () => {
  globalThis.location = { protocol: "https:" };
  try {
    await assert.rejects(
      request(base, "/api/books"),
      /HTTPS không thể gọi HTTP/,
    );
  } finally {
    delete globalThis.location;
  }
});

test("Protected writes forward Bearer auth and serialize JSON without changing caller headers", async () => {
  const headers = { Authorization: "Bearer test-token" };
  let captured;
  globalThis.fetch = async (url, init) => {
    captured = { url, ...init };
    return new Response("{}");
  };
  await request(base, "/api/books/1", {
    method: "PUT",
    body: { title: "Sách mẫu" },
    headers,
  });
  assert.equal(captured.url, base + "/api/books/1");
  assert.equal(captured.method, "PUT");
  assert.equal(captured.headers.Authorization, "Bearer test-token");
  assert.equal(captured.headers["Content-Type"], "application/json");
  assert.equal(captured.body, JSON.stringify({ title: "Sách mẫu" }));
  assert.deepEqual(headers, { Authorization: "Bearer test-token" });
});

test("HTTP status remains available for session expiry handling, including HTML error bodies", async () => {
  for (const body of ['{"message":"Expired"}', "<html>Unauthorized</html>"]) {
    globalThis.fetch = async () => new Response(body, { status: 401 });
    await assert.rejects(
      request(base, "/auth/me"),
      (error) => error.name === "HttpError" && error.status === 401,
    );
  }
});

test("Pending operation errors retain the request ID for safe retry and lookup", async () => {
  const operation = "d6e60009-a00d-4a31-90b6-267490983be2";
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ message: "Đang hoàn tác", operationId: operation }),
      { status: 503 },
    );
  await assert.rejects(
    request(base, "/api/borrows"),
    (error) => error.status === 503 && error.message.includes(operation),
  );
});
