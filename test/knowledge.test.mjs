import assert from "node:assert/strict";
import test from "node:test";

import { projectDir, searchChunks } from "../src/knowledge.mjs";

test("search ranks a git chunk by the words in the question", () => {
  const hits = searchChunks([
    { source: "git", text: "fix the pet floater clamp" },
    { source: "README.md", text: "unrelated notes" },
  ], "floater clamp");
  assert.equal(hits[0].source, "git");
  assert.equal(hits.length, 1);
});

test("a relative project path is refused", () => {
  assert.equal(projectDir("repo"), null);
  assert.equal(projectDir("/tmp/../etc"), null);
  assert.equal(projectDir("/Users/pen/dev/ChamberPets"), "/Users/pen/dev/ChamberPets");
});
