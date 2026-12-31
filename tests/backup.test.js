import { begin } from "../src/tracking.js";
import test from "node:test";
import assert from "node:assert/strict";
import { backup, unpack } from "../src/backup.js";
import { blank } from "../src/draft.js";
import { example } from "./grid-fixture.js";
import { cloud } from "../server/cloud.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import express from "express";
test("partial and complete plans survive JSON round trips", () => {
  for (const plan of [blank(), { ...example(), theme: "Midnight" }])
    assert.deepEqual(unpack(JSON.parse(JSON.stringify(backup(plan)))), plan);
});
test("unsupported or malformed backups fail validation", () => {
  for (const mutate of [
    (b) => b.version++,
    (b) => b.year++,
    (b) => (b.draft.theme = "unavailable"),
    (b) => (b.draft.password = "unexpected"),
    (b) => (b.draft.schedule.items["1-1"].text = {}),
    (b) => (b.draft.pillars.items[2].id = 1),
    (b) => (b.draft.answers[1] = "a".repeat(401)),
  ]) {
    const b = backup(example());
    mutate(b);
    assert.throws(() => unpack(b));
  }
});
test("private plans, concurrent sync, restart, recovery and deletion", async (t) => {
  const dir = mkdtempSync(tmpdir() + "/v64-");
  let router, server;
  async function boot() {
    router = cloud(dir + "/test.sqlite");
    server = express().use(router).listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
  }
  function stop() {
    server.close();
    router.close();
  }
  await boot();
  t.after(() => {
    stop();
    rmSync(dir, { recursive: true, force: true });
  });
  const call = (path, token = "", body, method = body ? "POST" : "GET") =>
    fetch("http://127.0.0.1:" + server.address().port + "/" + path, {
      method,
      headers: {
        cookie: token,
        "Content-Type": "application/json",
        "X-Vision64": "1",
      },
      body: body && JSON.stringify(body),
    });
  const cookie = (r) => r.headers.get("set-cookie").split(";")[0];
  assert.equal(
    (await fetch("http://127.0.0.1:" + server.address().port + "/plan")).status,
    403,
  );
  const auth = { username: "first_user", password: "example only passphrase" };
  const first = await call("register", "", auth);
  assert.equal(first.status, 200);
  assert.match(
    first.headers.get("set-cookie"),
    /HttpOnly; Secure; SameSite=Strict/,
  );
  const a = cookie(first),
    code = (await first.json()).recovery;
  const b = cookie(
    await call("register", "", { ...auth, username: "second_user" }),
  );
  const read = async (token) => (await call("plan", token)).json();
  const user = await read(a);
  assert.equal(user.backup, null);
  const request = {
    owner: user.owner,
    revision: 0,
    consent: true,
    backup: backup(begin(example(), "2027-01-01")),
  };
  assert.equal((await call("plan", "", request, "PUT")).status, 401);
  assert.equal(
    (await call("plan", a, { ...request, consent: false }, "PUT")).status,
    400,
  );
  assert.equal(
    (await call("plan", a, { ...request, backup: {} }, "PUT")).status,
    400,
  );
  assert.equal((await call("plan", b, request, "PUT")).status, 409);
  const writes = await Promise.all(
    [1, 2].map(() => call("plan", a, request, "PUT")),
  );
  assert.deepEqual(writes.map((r) => r.status).sort(), [204, 409]);
  assert.equal((await read(b)).backup, null);
  stop();
  await boot();
  assert.deepEqual((await read(a)).backup, request.backup);
  const other = cookie(await call("login", "", auth));
  assert.equal((await read(other)).revision, 1);
  const reset = { ...auth, code, password: "a new example password" };
  const recovered = cookie(await call("recover", "", reset));
  assert.equal((await call("recover", "", reset)).status, 401);
  assert.equal((await call("plan", a)).status, 401);
  assert.equal((await call("plan", other)).status, 401);
  const v = { owner: user.owner, revision: 1 };
  assert.equal((await call("plan", recovered, v, "DELETE")).status, 204);
  assert.equal((await read(recovered)).backup, null);
  assert.equal(
    (
      await call(
        "account",
        recovered,
        { ...v, revision: 2, password: reset.password },
        "DELETE",
      )
    ).status,
    204,
  );
  assert.equal((await call("plan", recovered)).status, 401);
  assert.equal((await call("logout", b, {})).status, 204);
  assert.equal((await call("plan", b)).status, 401);
});
test("guest-only mode and private database location", async (t) => {
  assert.throws(() => cloud("dist/store.sqlite"));
  const server = express().use(cloud("")).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  assert.equal(
    (await fetch("http://127.0.0.1:" + server.address().port + "/plan")).status,
    503,
  );
});
