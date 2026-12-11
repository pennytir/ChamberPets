// Copyright (c) 2026 Penelope Rose. MIT License.

const FORBIDDEN = /\b(shame|streak|sick|sickness|death|die|died|dead|kill)\b/i;
const WATER = new Set([1, 2, 3]);
const FOCUS = new Set([25, 50, 90]);

export const personaKey = "chamberpets.persona";

export const sanitizeReminders = (value) => {
  if (!value || typeof value !== "object") return {};
  const reminders = {};
  if (WATER.has(value.waterHours)) reminders.waterHours = value.waterHours;
  if (FOCUS.has(value.focusMinutes)) reminders.focusMinutes = value.focusMinutes;
  return reminders;
};

export const templateCard = (fields) => {
  const kind = fields?.kind === "mate" ? "mate" : "pet";
  const name = String(fields?.name ?? "").trim().slice(0, 60);
  const given = String(fields?.summary ?? "").trim().slice(0, 280);
  const summary = given || (name ? `${name} is a ${kind}.` : `They are a ${kind}.`);
  const traits = (Array.isArray(fields?.traits) ? fields.traits : [])
    .map((trait) => String(trait).trim())
    .filter(Boolean)
    .slice(0, 8);
  return { kind, name, pronouns: "they", summary, traits, reminders: sanitizeReminders(fields?.reminders) };
};

export const retake = (card, wipe) => {
  const next = templateCard({ kind: "pet", name: "", summary: "", traits: [] });
  next.reminders = wipe ? {} : sanitizeReminders(card?.reminders);
  return next;
};

const parseDraft = (text, base) => {
  const start = String(text).indexOf("{");
  const end = String(text).lastIndexOf("}");
  if (start < 0 || end <= start) return { ok: false, reason: "not JSON" };
  let raw;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    return { ok: false, reason: "not JSON" };
  }
  if (typeof raw?.summary !== "string" || !Array.isArray(raw.traits) || raw.traits.some((trait) => typeof trait !== "string")) {
    return { ok: false, reason: "missing summary or traits" };
  }
  const joined = `${raw.summary} ${raw.traits.join(" ")}`;
  if (FORBIDDEN.test(joined) || /\bit\b/i.test(joined)) return { ok: false, reason: "use they, and no shame, streak, sickness, or death" };
  return {
    ok: true,
    card: {
      ...base,
      summary: raw.summary.trim().slice(0, 280),
      traits: raw.traits.map((trait) => trait.trim()).filter(Boolean).slice(0, 8),
    },
  };
};

export const draftPrompt = (card, reason) => {
  const repair = reason ? ` The last card was rejected: ${reason}.` : "";
  return `Return JSON only: {"summary":"...","traits":["..."]}. ${card.name || "They"} is a ${card.kind}. Use they, never it. Traits describe them, never the person who keeps them. No shame, streak, sickness, or death.${repair}\n${card.summary}\n${card.traits.join("\n")}`;
};

export const draftCard = async (fields, generate) => {
  const template = templateCard(fields);
  if (!generate) return { card: template, source: "template" };
  let reason = "";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let text = "";
    try {
      text = await generate(draftPrompt(template, reason));
    } catch {
      return { card: template, source: "template" };
    }
    const parsed = parseDraft(String(text ?? ""), template);
    if (parsed.ok) return { card: parsed.card, source: "model" };
    reason = parsed.reason;
  }
  return { card: template, source: "template" };
};
