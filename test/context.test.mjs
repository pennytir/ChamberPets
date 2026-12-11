import assert from "node:assert/strict";
import test from "node:test";

import { contextLine, contextNotice } from "../src/context.mjs";

test("context warns at three quarters and near full", () => {
  assert.equal(contextNotice(70, 100), null);
  assert.equal(contextNotice(75, 100), "yellow");
  assert.equal(contextNotice(90, 100), "red");
  assert.equal(contextNotice(10, null), null);
  assert.equal(contextLine("yellow"), "Context is getting full.");
});
