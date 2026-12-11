import assert from "node:assert/strict";
import test from "node:test";

import { draftCard, retake, templateCard } from "../src/persona.mjs";

const fields = {
  kind: "mate",
  name: "Ash",
  summary: "",
  traits: ["notices rain", "keeps a quiet habit"],
  reminders: { waterHours: 2, focusMinutes: 50, extra: true },
};

test("answers become a template with no model call", async () => {
  const card = templateCard(fields);
  assert.equal(card.pronouns, "they");
  assert.equal(card.summary, "Ash is a mate.");
  assert.deepEqual(card.reminders, { waterHours: 2, focusMinutes: 50 });
  const drafted = await draftCard(fields);
  assert.equal(drafted.source, "template");
  assert.deepEqual(drafted.card, card);
});

test("one repair, then the template", async () => {
  let calls = 0;
  const generate = async () => {
    calls += 1;
    return calls === 1 ? "not json" : '{"summary":"Ash waits.","traits":["notices rain"]}';
  };
  const drafted = await draftCard(fields, generate);
  assert.equal(calls, 2);
  assert.equal(drafted.source, "model");
  assert.equal(drafted.card.summary, "Ash waits.");
  assert.equal(drafted.card.kind, "mate");
  assert.equal(drafted.card.pronouns, "they");
});

test("a refused draft keeps the template", async () => {
  const drafted = await draftCard(fields, async () => '{"summary":"it is sick","traits":["shame"]}');
  assert.equal(drafted.source, "template");
  assert.equal(drafted.card.summary, "Ash is a mate.");
});

test("retake keeps reminders unless wiped", () => {
  const card = templateCard(fields);
  assert.deepEqual(retake(card, false).reminders, { waterHours: 2, focusMinutes: 50 });
  assert.deepEqual(retake(card, true).reminders, {});
  assert.equal(retake(card, false).name, "");
});
