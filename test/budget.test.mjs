import assert from "node:assert/strict";
import test from "node:test";

import { clampPetOrigin, clampPetSize, defaultPetOrigin, petMood } from "../src/index.ts";

test("mood is a string, not a timer or a frame", () => {
  assert.equal(petMood(true), "thinking");
  assert.equal(petMood(false), "idle");
  assert.equal(clampPetSize(400), 72);
  assert.equal(clampPetSize(72), 72);
});

test("one hundred thousand placements reuse one object and stay under 8 KiB", () => {
  const origin = { x: 0, y: 0 };
  for (let i = 0; i < 10_000; i += 1) defaultPetOrigin(origin, 800, 600, 72, 0, false);
  if (global.gc) global.gc();
  const before = process.memoryUsage().heapUsed;
  for (let i = 0; i < 100_000; i += 1) {
    defaultPetOrigin(origin, 800, 600, 72, i % 4, false);
    clampPetOrigin(origin, 400, 300, 72);
  }
  if (global.gc) global.gc();
  const delta = process.memoryUsage().heapUsed - before;
  assert.ok(delta < 8 * 1024, `heap grew ${delta} bytes`);
});
