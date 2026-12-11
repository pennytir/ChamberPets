import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { dicebearUrl, generateAvatar } from "../src/avatar.mjs";
import { buildPetFile, parsePetFile } from "../src/petfile.mjs";

test("an animal face generates once, then serves the cache", async () => {
  const dir = await mkdtemp(join(tmpdir(), "chamberpets-"));
  let calls = 0;
  const execImpl = async () => { calls += 1; return "<svg>cat</svg>"; };
  const first = await generateAvatar({ kind: "pet", style: "cats", seed: "miso", dataDir: dir, execImpl });
  const second = await generateAvatar({ kind: "pet", style: "cats", seed: "miso", dataDir: dir, execImpl });
  assert.equal(calls, 1);
  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.match(first.meta.license, /Animatar/);
});

test("a missing animal generator is named, not swapped", async () => {
  const dir = await mkdtemp(join(tmpdir(), "chamberpets-"));
  await assert.rejects(
    generateAvatar({ kind: "pet", style: "cats", seed: "miso", dataDir: dir, execImpl: async () => { throw new Error("ENOENT"); } }),
    /animatar-cli is not installed/,
  );
});

test("a mate face comes from the DiceBear HTTP API, then serves the cache", async () => {
  const dir = await mkdtemp(join(tmpdir(), "chamberpets-"));
  const urls = [];
  const fetchImpl = async (url) => { urls.push(url); return { ok: true, text: async () => "<svg>face</svg>" }; };
  const first = await generateAvatar({ kind: "mate", style: "lorelei", seed: "ash", dataDir: dir, fetchImpl });
  const second = await generateAvatar({ kind: "mate", style: "lorelei", seed: "ash", dataDir: dir, fetchImpl });
  assert.equal(urls.length, 1);
  assert.equal(urls[0], dicebearUrl("lorelei", "ash"));
  assert.match(urls[0], /api\.dicebear\.com\/11\.x\/lorelei\/svg\?seed=ash/);
  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.match(first.meta.license, /CC0 1\.0/);
});

test("a mate face names the API when it cannot be reached", async () => {
  const dir = await mkdtemp(join(tmpdir(), "chamberpets-"));
  await assert.rejects(
    generateAvatar({ kind: "mate", style: "lorelei", seed: "ash", dataDir: dir, fetchImpl: async () => { throw new Error("offline"); } }),
    /DiceBear HTTP API could not be reached/,
  );
});

test("a pet file round-trips persona, face, and license", () => {
  const text = buildPetFile({
    persona: { kind: "mate", name: "Ash", summary: "Ash waits.", traits: ["notices rain"], reminders: { waterHours: 2 } },
    avatar: { kind: "mate", style: "lorelei", seed: "ash", license: "DiceBear lorelei", dataBase64: Buffer.from("<svg>face</svg>").toString("base64") },
  });
  const parsed = parsePetFile(text);
  assert.equal(parsed.persona.name, "Ash");
  assert.equal(parsed.persona.pronouns, "they");
  assert.equal(parsed.avatar.license, "DiceBear lorelei");
  assert.equal(Buffer.from(parsed.avatar.dataBase64, "base64").toString(), "<svg>face</svg>");
  assert.equal(parsePetFile("{}"), null);
  assert.equal(parsePetFile("nope"), null);
});
