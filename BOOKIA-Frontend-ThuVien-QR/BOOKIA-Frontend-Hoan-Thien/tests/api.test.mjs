import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/services/backend.ts";
const connection = {
  id: "lan",
  name: "LAN",
  url: "http://books.test",
  readerUrl: "http://readers.test",
  borrowUrl: "http://borrows.test",
  authUrl: "http://auth.test",
  profile: "paged",
};

test("LAN mode requires the exact three services to explicitly report labMode", async () => {
  globalThis.fetch = async (url) => {
    const service = url.startsWith(connection.url)
      ? "book-service"
      : url.startsWith(connection.readerUrl)
        ? "reader-service"
        : "borrow-service";
    return new Response(
      JSON.stringify({ service, labMode: true, authentication: "DEFERRED" }),
    );
  };
  assert.equal(
    await api.verifyLab(connection, new AbortController().signal),
    true,
  );
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        service: "book-service",
        labMode: false,
        authentication: "DEFERRED",
      }),
    );
  await assert.rejects(
    api.verifyLab(connection, new AbortController().signal),
    /chưa bật LAB_MODE/,
  );
});

test("Borrow adapter sends the idempotency key without an internal server secret", async () => {
  const operation = "31257619-c5bb-4dcc-9cca-8391099a413f";
  let request;
  globalThis.fetch = async (url, init) => {
    request = { url, ...init };
    return new Response(
      JSON.stringify({ id: 1, status: "BORROWED", workflow: "ACTIVE" }),
    );
  };
  await api.createLoan(connection, 2, 3, 14, operation);
  assert.equal(request.url, "http://borrows.test/api/v1/borrows");
  assert.equal(request.headers["Idempotency-Key"], operation);
  assert.equal(request.headers["X-Internal-Key"], undefined);
  assert.equal(request.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(request.body), {
    readerId: 2,
    bookId: 3,
    borrowDays: 14,
  });
});
