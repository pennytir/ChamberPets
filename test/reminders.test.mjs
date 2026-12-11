import assert from "node:assert/strict";
import test from "node:test";

import { REMINDERS, REMINDER_CATEGORIES, reminderContext } from "../src/reminders.mjs";

test("all five categories ship ten ideas each", () => {
  assert.deepEqual(REMINDER_CATEGORIES, ["health", "productivity", "mindfulness", "hygiene", "social"]);
  assert.equal(REMINDERS.length, 50);
  assert.equal(REMINDERS.filter((item) => item.category === "health").length, 10);
});

test("a stretch and water question gets the health ideas", () => {
  const context = reminderContext("remind me to stretch and drink water");
  assert.match(context, /health:/);
  assert.match(context, /20-20-20/);
  assert.equal(reminderContext("hello"), "");
});
