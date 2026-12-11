// Copyright (c) 2026 Penelope Rose. MIT License.

import { connectHost, HostRequestError } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { draftCard, personaKey, retake, templateCard } from "../src/persona.mjs";

const host = connectHost();
const status = document.querySelector("#status");
const detail = document.querySelector("#detail");
const button = document.querySelector("#check");
if (!(status instanceof HTMLElement) || !(detail instanceof HTMLElement) || !(button instanceof HTMLButtonElement)) {
  throw new Error("panel markup is missing");
}

const show = (line: string, extra = ""): void => {
  status.textContent = line;
  detail.textContent = extra;
};

const check = async (): Promise<void> => {
  button.disabled = true;
  show("Checking the service.");
  try {
    const health = await host.serviceRequest({ method: "GET", path: "/health" });
    const state = await host.serviceStatus();
    const ready = state.status === "ready" && health.status === 200;
    show(ready ? "Service is ready." : `Service is ${state.status}.`, `HTTP ${health.status}`);
  } catch (error) {
    const text = error instanceof HostRequestError ? `${error.code}: ${error.message}` : String(error);
    show("Service did not answer.", text);
  } finally {
    button.disabled = false;
  }
};

button.addEventListener("click", () => {
  void check();
});

const field = (id: string): HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement => {
  const node = document.querySelector(id);
  if (!(node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement)) {
    throw new Error(`missing ${id}`);
  }
  return node;
};

const kind = field("#kind");
const name = field("#name");
const summary = field("#summary");
const traits = field("#traits");
const water = field("#water");
const focus = field("#focus");
const cardLine = document.querySelector("#card");
if (!(cardLine instanceof HTMLElement)) throw new Error("missing card");

const readFields = () => templateCard({
  kind: kind.value,
  name: name.value,
  summary: summary.value,
  traits: traits.value.split("\n"),
  reminders: {
    waterHours: Number(water.value),
    focusMinutes: Number(focus.value),
  },
});

const showCard = (card: { summary: string; source?: string }, source = "template"): void => {
  cardLine.textContent = `${source}: ${card.summary}`;
};

const fill = (card: ReturnType<typeof templateCard>): void => {
  kind.value = card.kind;
  name.value = card.name;
  summary.value = card.summary;
  traits.value = card.traits.join("\n");
  water.value = card.reminders.waterHours ? String(card.reminders.waterHours) : "";
  focus.value = card.reminders.focusMinutes ? String(card.reminders.focusMinutes) : "";
};

const save = async (card: ReturnType<typeof templateCard>, source: string): Promise<void> => {
  await host.storage.set(personaKey, card);
  showCard(card, source);
};

document.querySelector("#save")?.addEventListener("click", () => {
  const defaults = readFields();
  void save(defaults, "template").then(async () => {
    const drafted = await draftCard(defaults, async (prompt) => (await host.generate({ prompt, maxOutputTokens: 400 })).text);
    await save(drafted.card, drafted.source);
  }).catch((error: unknown) => {
    show(error instanceof HostRequestError ? `${error.code}: ${error.message}` : String(error));
  });
});

const retakeTo = (wipe: boolean): void => {
  const next = retake(readFields(), wipe);
  fill(next);
  void save(next, "template");
};

document.querySelector("#keep")?.addEventListener("click", () => retakeTo(false));
document.querySelector("#wipe")?.addEventListener("click", () => retakeTo(true));

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  void check();
  void host.storage.get(personaKey).then((stored) => {
    if (stored && typeof stored === "object") fill(templateCard(stored));
  }).catch(() => undefined);
});
