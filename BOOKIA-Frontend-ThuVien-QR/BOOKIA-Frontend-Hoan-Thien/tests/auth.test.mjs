import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/services/backend.ts";
const c = { id: "test", name: "Test", url: "http://books.test", readerUrl: "http://readers.test",
  borrowUrl: "http://borrows.test", authUrl: "http://auth.test", profile: "paged", access: "jwt" };
const signal = () => new AbortController().signal;
const json = (value, status = 200) => new Response(JSON.stringify(value), {status});

test("Login sends username, then verifies identity via /me; no password in the session", async () => {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({url, ...init});
    return url.endsWith("/login") ? json({accessToken: "test-token", tokenType: "Bearer", expiresInSeconds: 3600})
      : json({id: 3, username: "an", fullName: "Nguyễn Văn An", role: "CLIENT"});
  };
  const session = await api.login(c, " an ", "test-password");
  assert.deepEqual(JSON.parse(calls[0].body), {username: "an", password: "test-password"});
  assert.equal(calls[0].url, c.authUrl + "/api/v1/auth/login");
  assert.equal(calls[1].headers.Authorization, "Bearer test-token");
  assert.equal(calls[1].url, c.authUrl + "/api/v1/auth/me");
  assert.equal(session.user.id, "3"); assert.equal(session.user.role, "CLIENT");
  assert.equal(session.user.username, "an"); assert.ok(session.expiresAt > Date.now());
  assert.ok(!JSON.stringify(session).includes("test-password")); assert.equal(session.refreshToken, undefined);
});
test("Invalid login returns 401 and never resolves to a demo session", async () => {
  globalThis.fetch = async () => json({message: "Sai tên đăng nhập hoặc mật khẩu"}, 401);
  await assert.rejects(api.login(c, "an", "wrong"), e => e.status === 401);
});
test("Registration matches Auth DTO without requesting a privileged role", async () => {
  let captured;
  globalThis.fetch = async (url, init) => { captured = {url, ...init}; return json({id: 5, username: "linh", fullName: "Linh", role: "CLIENT"}, 201); };
  const result = await api.register(c, "Linh", "linh", "sample-only");
  assert.deepEqual(JSON.parse(captured.body), {fullName: "Linh", username: "linh", password: "sample-only"});
  assert.equal(captured.url, c.authUrl + "/api/v1/auth/register"); assert.equal(result.id, "5");
});
test("All protected mutations forward JWT; borrowing also retains idempotency keys", async () => {
  const calls=[];
  globalThis.fetch = async (url, init) => { calls.push({url, ...init}); return json({id: 1, status: "BORROWED", workflow: "ACTIVE"}); };
  const key = "31257619-c5bb-4dcc-9cca-8391099a413f";
  await api.createLoan(c, 2, 3, 14, key, "token");
  await api.extendLoan(c, 1, 7, key, "token");
  await api.returnLoan(c, 1, "token", true);
  await api.operation(c, key, "token");
  await api.saveBook(c, "token", {title: "Sách", author: "An", category: "Văn học", publishedYear: 2026, price: 0});
  await api.deleteBook(c, "token", 4);
  await api.saveReader(c, "token", {fullName: "An", email: "an@example.test", phone: "", userId: "3", address: "", maxBorrowLimit: 5, status: "ACTIVE"});
  await api.renewReader(c, "token", 1); await api.deleteReader(c, "token", 2);
  await api.addCopy(c, "token", 3); await api.updateCopy(c, "token", 1, "DAMAGED"); await api.deleteCopy(c, "token", 2);
  for(const call of calls) { assert.equal(call.headers.Authorization, "Bearer token"); assert.equal(call.headers["X-Internal-Key"], undefined); }
  assert.equal(calls[0].headers["Idempotency-Key"],key); assert.equal(calls[1].headers["Idempotency-Key"],key);
  assert.equal(calls[2].url,c.borrowUrl+"/api/v1/borrows/1/return?damaged=true");
  assert.deepEqual(JSON.parse(calls[0].body), {readerId:2,bookId:3,borrowDays:14});
});
test("Reader and loan reads address only the requested owner and include JWT", async () => {
  const calls=[];
  globalThis.fetch = async (url, init) => { calls.push({url, ...init}); return json([]); };
  await api.reader(c,"3","token",signal()); await api.loans(c,"token",signal(),7);
  assert.equal(calls[0].url, c.readerUrl+"/api/v1/readers/by-user/3");
  assert.equal(calls[1].url, c.borrowUrl+"/api/v1/borrows/reader/7");
  assert.ok(calls.every(x=>x.headers.Authorization==="Bearer token"));
});
test("Service diagnostics distinguish JWT, lab mode, wrong service and unavailable service", async () => {
  globalThis.fetch = async url => {
    if(url.startsWith(c.borrowUrl)) throw new TypeError("offline");
    const service = url.startsWith(c.authUrl) ? "auth-service" : url.startsWith(c.url) ? "book-service" : "reader-service";
    return json({service,status:"UP",labMode: service === "reader-service",authentication:service === "reader-service" ? "DEFERRED" : "JWT"});
  };
  const rows = await api.inspect(c);
  assert.equal(rows.length,4); assert.equal(rows[0].ok,true); assert.equal(rows[1].labMode,false);
  assert.equal(rows[2].labMode,true); assert.equal(rows[3].ok,false);
  globalThis.fetch = async()=>json({service:"wrong",status:"UP"}); assert.ok((await api.inspect(c)).every(r=>!r.ok));
});
test("Catalog search, category, page and sort are encoded for the real service", async () => {
  let url;
  globalThis.fetch = async u => { url = new URL(u); return json({content:[],totalElements:0,totalPages:0,page:2,size:8}); };
  await api.bookPage(c,{title:"Dế Mèn & bạn",category:"Văn học",sort:"publishedYear,desc",page:2,size:8},signal());
  assert.equal(url.pathname,"/api/v1/books");
  for(const [k,v] of Object.entries({title:"Dế Mèn & bạn",category:"Văn học",sort:"publishedYear,desc",page:"2",size:"8"})) assert.equal(url.searchParams.get(k),v);
});
test("Admin account creation and listing follow the supported contract", async () => {
  let captured;
  globalThis.fetch = async (url,init) => { captured={url,...init}; const user={id:8,username:"thu-thu",fullName:"Thủ thư",role:"LIBRARIAN"}; return json(init.method==="POST"?user:[user]); };
  const users=await api.users(c,"admin-token",signal()); assert.equal(users[0].role,"LIBRARIAN");
  await api.createAccount(c,"admin-token",{username:"thu-thu",fullName:"Thủ thư",password:"sample-only",role:"LIBRARIAN"});
  assert.equal(captured.headers.Authorization,"Bearer admin-token"); assert.equal(captured.url,c.authUrl+"/api/v1/auth/accounts");
  assert.equal(JSON.parse(captured.body).role,"LIBRARIAN");
});
test("Forbidden writes preserve HTTP 403 rather than reporting success", async () => {
  globalThis.fetch=async()=>json({message:"Không đủ quyền"},403);
  await assert.rejects(api.saveBook(c,"client-token",{}),e=>e.status===403);
  await assert.rejects(api.loans(c,"client-token",signal(),999),e=>e.status===403);
});
