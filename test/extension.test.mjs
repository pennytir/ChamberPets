import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { test } from "node:test";

import { requestedCapabilities } from "../src/extension.mjs";
import { startHealthService } from "../src/health.mjs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

const freePort = () => new Promise((resolve, reject) => {
  const probe = createServer();
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", () => {
    const address = probe.address();
    const port = typeof address === "object" && address ? address.port : 0;
    probe.close(() => resolve(port));
  });
});

test("the extension asks for prompt, files, and a service", () => {
  const contributes = pkg.openchamber.contributes;
  assert.equal(pkg.openchamber.apiVersion, 1);
  assert.equal(pkg.openchamber.engines.openchamber, ">=2.9.0");
  assert.equal(contributes.panel.id, "chamberpets");
  assert.equal(contributes.panel.entry, "panel/index.html");
  assert.equal(contributes.service.entry, "service/main.js");
  assert.equal(contributes.service.runtime, "host");
  assert.equal(contributes.pet, undefined);
  assert.equal(contributes.skills, "skills");
  assert.deepEqual(requestedCapabilities(contributes), ["prompt", "files", "model", "sessions", "service", "skills"]);
});

test("the panel does not reach localhost", () => {
  const html = readFileSync(new URL("../panel/index.html", import.meta.url), "utf8");
  assert.match(html, /src="main\.js"/);
  assert.equal(html.includes("localhost"), false);
  assert.equal(html.includes("127.0.0.1"), false);
});

test("health answers only a bearer on loopback", async () => {
  const token = "test-token";
  const server = startHealthService({ port: 0, token });
  await once(server, "listening");
  const address = server.address();
  assert.equal(address.address, "127.0.0.1");
  const port = address.port;
  const denied = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(denied.status, 401);
  const health = await fetch(`http://127.0.0.1:${port}/health`, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });
  server.close();
  await once(server, "close");
});

test("speak hands bounded text to the speaker and refuses long text", async () => {
  const said = [];
  const server = startHealthService({
    port: 0,
    token: "speak-token",
    speakImpl: async (text) => { said.push(text); },
  });
  await once(server, "listening");
  const port = server.address().port;
  const headers = { authorization: "Bearer speak-token", "content-type": "application/json" };
  const denied = await fetch(`http://127.0.0.1:${port}/speak`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  assert.equal(denied.status, 401);
  const ok = await fetch(`http://127.0.0.1:${port}/speak`, { method: "POST", headers, body: JSON.stringify({ text: "hello" }) });
  assert.equal(ok.status, 200);
  assert.deepEqual(said, ["hello"]);
  const long = await fetch(`http://127.0.0.1:${port}/speak`, { method: "POST", headers, body: JSON.stringify({ text: "x".repeat(501) }) });
  assert.equal(long.status, 400);
  const stop = await fetch(`http://127.0.0.1:${port}/speak/stop`, { method: "POST", headers });
  assert.equal(stop.status, 200);
  server.close();
  await once(server, "close");
});

test("the service starts the floater once and stops it", async () => {
  const { EventEmitter } = await import("node:events");
  const { fileURLToPath } = await import("node:url");
  const launches = [];
  let child = null;
  const server = startHealthService({
    port: 0,
    token: "floater-token",
    petBinary: process.execPath,
    spawnImpl: (bin, args) => {
      launches.push([bin, ...args]);
      child = new EventEmitter();
      child.killed = false;
      child.kill = () => { child.killed = true; };
      return child;
    },
  });
  await once(server, "listening");
  const port = server.address().port;
  const headers = { authorization: "Bearer floater-token", "content-type": "application/json" };
  const facePath = fileURLToPath(new URL("../LICENSE", import.meta.url));
  const first = await fetch(`http://127.0.0.1:${port}/floater/start`, { method: "POST", headers, body: JSON.stringify({ facePath, title: "Pet", size: 999 }) });
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { started: true, running: true });
  assert.equal(launches[0][2], "72");
  const again = await fetch(`http://127.0.0.1:${port}/floater/start`, { method: "POST", headers, body: JSON.stringify({ facePath }) });
  assert.deepEqual(await again.json(), { started: false, running: true });
  assert.equal(launches.length, 1);
  const stop = await fetch(`http://127.0.0.1:${port}/floater/stop`, { method: "POST", headers });
  assert.equal(stop.status, 200);
  assert.equal(child.killed, true);
  server.close();
  await once(server, "close");
});

test("the host entry answers /health", async () => {
  const port = await freePort();
  const token = "entry-token";
  const child = spawn(process.execPath, ["service/main.js"], {
    cwd: new URL("..", import.meta.url),
    env: {
      ...process.env,
      OPENCHAMBER_SERVICE_PORT: String(port),
      OPENCHAMBER_SERVICE_TOKEN: token,
    },
    stdio: "ignore",
  });
  try {
    let body = null;
    for (let i = 0; i < 20; i += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/health`, {
          headers: { authorization: `Bearer ${token}` },
        });
        if (response.status === 200) {
          body = await response.json();
          break;
        }
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    }
    assert.deepEqual(body, { ok: true });
  } finally {
    child.kill();
    await once(child, "exit");
  }
});
