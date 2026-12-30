import { isAbsolute, resolve, dirname, basename } from "node:path";
import { realpathSync, existsSync, chmodSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { unpack, limit } from "../src/backup.js";
const derive = promisify(scrypt);
const random = () => randomBytes(32).toString("hex");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const ttl = 2 * 60 * 60 * 1000;
const name = "__Host-v64";
const cookie = { httpOnly: true, secure: true, sameSite: "strict", path: "/" };
const auth = z.strictObject({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,32}$/),
  password: z.string().min(12).max(128),
});
const version = z.strictObject({
  owner: z.string().length(64),
  revision: z.number().int().nonnegative(),
});
const change = version.extend({
  consent: z.literal(true),
  backup: z.unknown(),
});

export function cloud(file) {
  const router = express.Router();
  if (!file)
    return router.use((req, res) =>
      res.status(503).json({ error: "Cloud storage is not configured." }),
    );
  if (file !== ":memory:") {
    if (!isAbsolute(file))
      throw Error("Use an absolute path for Vision64 storage");
    const root = fileURLToPath(new URL("../", import.meta.url));
    const location = existsSync(file)
      ? realpathSync(file)
      : resolve(realpathSync(dirname(file)), basename(file));
    if (location.startsWith(root))
      throw Error("Keep Vision64 storage outside the application directory");
  }
  const db = new DatabaseSync(file);
  if (file !== ":memory:") chmodSync(file, 0o600);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(
 id TEXT PRIMARY KEY,username TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,
 verifier BLOB NOT NULL,recovery TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0,
 plan TEXT, updated TEXT);
 CREATE TABLE IF NOT EXISTS sessions(
 token TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires INTEGER NOT NULL);`);
  router.close = () => db.close();
  function session(res, id) {
    const secret = random();
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      hash(secret),
      id,
      Date.now() + ttl,
    );
    res.cookie(name, secret, { ...cookie, maxAge: ttl });
  }
  let windowEnd = 0,
    inProgress = 0,
    total = 0;
  const attempts = new Map();
  router.use(
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (
        req.get("X-Vision64") !== "1" ||
        (req.get("Sec-Fetch-Site") &&
          req.get("Sec-Fetch-Site") !== "same-origin")
      )
        return res.sendStatus(403);
      if (req.method !== "GET" && !req.is("application/json"))
        return res.sendStatus(415);
      db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
      next();
    },
    express.json({ limit: limit + 2048 }),
  );
  function throttle(req, res, next) {
    if (Date.now() >= windowEnd) {
      attempts.clear();
      windowEnd = Date.now() + 60000;
      total = 0;
    }
    const count = attempts.get(req.ip) || 0;
    if (count >= 12 || total >= 80 || inProgress >= 2)
      return res.sendStatus(429);
    total++;
    attempts.set(req.ip, count + 1);
    next();
  }
  router.post(
    ["/register", "/login", "/recover"],
    throttle,
    async (req, res) => {
      const recover = req.path === "/recover",
        create = req.path === "/register";
      const schema = recover
        ? auth.extend({ code: z.string().regex(/^[a-f0-9]{64}$/) })
        : auth;
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.sendStatus(400);
      const { username, password, code } = parsed.data;
      const user = db
        .prepare("SELECT id,salt,verifier FROM users WHERE username=?")
        .get(username);
      const salt = create || recover || !user ? random() : user.salt;
      let verifier;
      inProgress++;
      try {
        verifier = await derive(password, salt, 64, {
          N: 65536,
          r: 8,
          p: 2,
          maxmem: 96 * 1024 * 1024,
        });
      } finally {
        inProgress--;
      }
      const id = create ? random() : user?.id;
      let recovery;
      if (create) {
        recovery = random();
        if (
          !db
            .prepare(
              "INSERT OR IGNORE INTO users(id,username,salt,verifier,recovery) VALUES(?,?,?,?,?)",
            )
            .run(id, username, salt, verifier, hash(recovery)).changes
        )
          return res.sendStatus(409);
      } else if (recover) {
        recovery = random();
        if (
          !user ||
          !db
            .prepare(
              "UPDATE users SET salt=?, verifier=?, recovery=? WHERE id=? AND recovery=?",
            )
            .run(salt, verifier, hash(recovery), id, hash(code)).changes
        )
          return res.sendStatus(401);
        db.prepare("DELETE FROM sessions WHERE owner=?").run(id);
      } else if (
        !user ||
        !timingSafeEqual(verifier, user.verifier) ||
        !db.prepare("SELECT 1 FROM users WHERE id=? AND salt=?").get(id, salt)
      )
        return res.sendStatus(401);
      session(res, id);
      res.json({ recovery });
    },
  );
  router.use((req, res, next) => {
    const token = hash(
      req.headers.cookie?.match(
        /(?:^|;\s*)__Host-v64=([0-9a-f]{64})(?:;|$)/,
      )?.[1] || "",
    );
    const user = db
      .prepare(
        "SELECT id,username,revision,plan,updated FROM sessions JOIN users ON owner=id WHERE token=? AND expires>?",
      )
      .get(token, Date.now());
    if (!user) return res.sendStatus(401);
    res.locals = { user, token };
    next();
  });
  router.get("/plan", (req, res) => {
    const { id, username, revision, plan, updated } = res.locals.user;
    res.json({
      owner: id,
      username,
      revision,
      updated,
      backup: plan ? JSON.parse(plan) : null,
    });
  });
  router.post("/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(res.locals.token);
    res.clearCookie(name, cookie).sendStatus(204);
  });
  function write(req, res) {
    const upload = req.method === "PUT";
    const parsed = (upload ? change : version).safeParse(req.body);
    if (!parsed.success) return res.sendStatus(400);
    const { owner, revision, backup } = parsed.data;
    if (owner !== res.locals.user.id) return res.sendStatus(409);
    if (upload) {
      try {
        unpack(backup);
      } catch {
        return res.sendStatus(400);
      }
    }
    const result = db
      .prepare(
        "UPDATE users SET plan=?, updated=?, revision=revision+1 WHERE id=? AND revision=?",
      )
      .run(
        upload ? JSON.stringify(backup) : null,
        new Date().toISOString(),
        owner,
        revision,
      );
    return res.sendStatus(result.changes ? 204 : 409);
  }
  router.put("/plan", write);
  router.delete("/plan", write);
  router.delete("/account", throttle, async (req, res) => {
    const parsed = version
      .extend({ password: auth.shape.password })
      .safeParse(req.body);
    if (!parsed.success) return res.sendStatus(400);
    const { owner, revision, password } = parsed.data;
    if (owner !== res.locals.user.id) return res.sendStatus(409);
    const user = db
      .prepare("SELECT salt,verifier FROM users WHERE id=?")
      .get(owner);
    if (inProgress >= 2) return res.sendStatus(429);
    inProgress++;
    let verifier;
    try {
      verifier = await derive(password, user.salt, 64, {
        N: 65536,
        r: 8,
        p: 2,
        maxmem: 96 * 1024 * 1024,
      });
    } finally {
      inProgress--;
    }
    if (!timingSafeEqual(verifier, user.verifier)) return res.sendStatus(403);
    const deleted = db
      .prepare("DELETE FROM users WHERE id=? AND revision=? AND salt=?")
      .run(owner, revision, user.salt);
    if (!deleted.changes) return res.sendStatus(409);
    res.clearCookie(name, cookie).sendStatus(204);
  });
  router.use((err, req, res, next) =>
    res.sendStatus([400, 413].includes(err.status) ? err.status : 503),
  );
  return router;
}
