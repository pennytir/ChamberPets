// Copyright (c) 2026 Penelope Rose. MIT License.

import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import http from "node:http";
import { fileURLToPath } from "node:url";

import { generateAvatar, latestAvatar, writeAvatarFile } from "./avatar.mjs";
import { readGuide } from "./guide.mjs";
import { readIndex, refreshIndex, searchChunks } from "./knowledge.mjs";

export const HEALTH_PATH = "/health";

const readBody = (req, max = 4000) => new Promise((resolve, reject) => {
  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > max) reject(new Error("body too large"));
  });
  req.on("end", () => resolve(body));
  req.on("error", reject);
});

export const startHealthService = ({ port, token, dataDir = "", speakImpl, petBinary, spawnImpl } = {}) => {
  const binary = petBinary ?? fileURLToPath(new URL("../build/chamberpets-pet", import.meta.url));
  const launch = spawnImpl ?? ((bin, args) => spawn(bin, args, { stdio: "ignore" }));
  let floater = null;
  let speaking = null;
  const speak = speakImpl ?? ((text) => new Promise((resolve, reject) => {
    if (process.platform !== "darwin") {
      reject(new Error("say is macOS only"));
      return;
    }
    speaking = spawn("say", [text], { stdio: "ignore" });
    speaking.on("error", reject);
    speaking.on("close", () => { speaking = null; });
    resolve();
  }));
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("port must be an integer from 0 to 65535");
  }
  if (typeof token !== "string" || token.length < 1) {
    throw new Error("token is required");
  }
  const server = http.createServer((req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.headers.authorization !== `Bearer ${token}`) {
      send(401, { error: "unauthorized" });
      return;
    }
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (req.method === "GET" && url.pathname === HEALTH_PATH) {
      send(200, { ok: true });
      return;
    }
    if (req.method === "GET" && url.pathname === "/knowledge/search") {
      readIndex(dataDir, url.searchParams.get("d") ?? "").then((index) => {
        send(200, { hits: searchChunks(index?.chunks ?? [], url.searchParams.get("q") ?? "") });
      }).catch(() => send(500, { error: "index-unreadable" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/knowledge/refresh") {
      readBody(req).then((raw) => refreshIndex(JSON.parse(raw || "{}").directory, dataDir)).then((index) => {
        send(200, { updated: index.updated, chunks: index.chunks.length });
      }).catch(() => send(400, { error: "refresh-failed" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/speak") {
      readBody(req).then(async (raw) => {
        const text = String(JSON.parse(raw || "{}").text ?? "").trim();
        if (!text || text.length > 500) {
          send(400, { error: "text must be 1 to 500 characters" });
          return;
        }
        await speak(text);
        send(200, { spoken: true });
      }).catch(() => send(501, { error: "say-unavailable" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/speak/stop") {
      if (speaking && !speaking.killed) speaking.kill();
      speaking = null;
      send(200, { stopped: true });
      return;
    }
    if (req.method === "POST" && url.pathname === "/avatar") {
      readBody(req).then(async (raw) => {
        const body = JSON.parse(raw || "{}");
        const made = await generateAvatar({ kind: body.kind, style: body.style, seed: body.seed, dataDir });
        send(200, made);
      }).catch((error) => {
        const missing = error?.code === "animatar-missing" || error?.code === "dicebear-unavailable";
        send(missing ? 501 : 400, { error: String(error?.message ?? "avatar failed") });
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/avatar/import") {
      readBody(req, 3_000_000).then(async (raw) => {
        const made = await writeAvatarFile({ ...JSON.parse(raw || "{}"), dataDir });
        send(200, made);
      }).catch((error) => send(400, { error: String(error?.message ?? "import failed") }));
      return;
    }
    if (req.method === "GET" && url.pathname === "/avatar/current") {
      latestAvatar(dataDir).then((current) => send(200, { current })).catch(() => send(500, { error: "avatar-unreadable" }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/floater/start") {
      readBody(req).then(async (raw) => {
        const body = JSON.parse(raw || "{}");
        const facePath = String(body.facePath ?? "");
        const size = Number.isInteger(body.size) ? Math.min(72, Math.max(48, body.size)) : 72;
        const title = String(body.title ?? "Pet").slice(0, 60);
        if (!facePath.startsWith("/")) throw Object.assign(new Error("facePath must be absolute"), { status: 400 });
        await access(facePath).catch(() => { throw Object.assign(new Error("face file not found"), { status: 404 }); });
        if (floater) {
          send(200, { started: false, running: true });
          return;
        }
        await access(binary).catch(() => { throw Object.assign(new Error("floater binary missing; build/chamberpets-pet not found"), { status: 501 }); });
        floater = launch(binary, [facePath, String(size), title]);
        floater.on("exit", () => { floater = null; });
        send(200, { started: true, running: true });
      }).catch((error) => send(error?.status ?? 400, { error: String(error?.message ?? "floater failed") }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/floater/stop") {
      if (floater && !floater.killed) floater.kill();
      floater = null;
      send(200, { stopped: true });
      return;
    }
    if (req.method === "GET" && url.pathname === "/guide") {
      readGuide(url.searchParams.get("q") ?? "").then((guide) => send(200, { guide })).catch(() => send(502, { error: "docs-unavailable" }));
      return;
    }
    send(404, { error: "not-found" });
  });
  server.listen(port, "127.0.0.1");
  return server;
};
