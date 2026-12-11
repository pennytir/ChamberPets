import assert from "node:assert/strict";
import test from "node:test";

import { goalPrompt, shouldAskGoal } from "../src/goal.mjs";

test("a new session asks for a goal once", () => {
  assert.equal(shouldAskGoal("ses-1", undefined), true);
  assert.equal(shouldAskGoal("ses-1", "ses-1"), false);
  assert.equal(shouldAskGoal(null, undefined), false);
});

test("a goal prompt names the finish line and what they work with", () => {
  const prompt = goalPrompt("Add the export tests and make them pass", "ChamberPets panel");
  assert.match(prompt, /self-contained/);
  assert.match(prompt, /ChamberPets panel/);
  assert.equal(goalPrompt("fix", "panel"), null);
});
