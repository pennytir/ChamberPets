// Copyright (c) 2026 Penelope Rose. MIT License.

import http from "node:http";

import { readGuide } from "./guide.mjs";

export const HEALTH_PATH = "/health";

export const startHealthService = ({ port, token }) => {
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
    if (req.method === "GET" && url.pathname === "/guide") {
      readGuide(url.searchParams.get("q") ?? "").then((guide) => send(200, { guide })).catch(() => send(502, { error: "docs-unavailable" }));
      return;
    }
    send(404, { error: "not-found" });
  });
  server.listen(port, "127.0.0.1");
  return server;
};
