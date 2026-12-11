// Copyright (c) 2026 Penelope Rose. MIT License.

import { spawn } from "node:child_process";
import http from "node:http";

import { readGuide } from "./guide.mjs";
import { readIndex, refreshIndex, searchChunks } from "./knowledge.mjs";

export const HEALTH_PATH = "/health";

const readBody = (req) => new Promise((resolve, reject) => {
  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > 4000) reject(new Error("body too large"));
  });
  req.on("end", () => resolve(body));
  req.on("error", reject);
});

export const startHealthService = ({ port, token, dataDir = "", speakImpl } = {}) => {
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
    if (req.method === "GET" && url.pathname === "/guide") {
      readGuide(url.searchParams.get("q") ?? "").then((guide) => send(200, { guide })).catch(() => send(502, { error: "docs-unavailable" }));
      return;
    }
    send(404, { error: "not-found" });
  });
  server.listen(port, "127.0.0.1");
  return server;
};
