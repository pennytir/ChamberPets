// Copyright (c) 2026 Penelope Rose. MIT License.

import { connectHost, HostRequestError } from "@openchamber/sdk";
import { applyHostReady, mountBadge, mountButton, mountSelect, mountTabs, mountText, mountTextField } from "@openchamber/sdk/ui";
import { contextLine, contextNotice } from "../src/context.mjs";
import { MCP_MARKETS, SKILLS_SH_URL, docUrl, docPathFor, localReply, mcpSearchLine, shouldCheckDocs, skillSearchLine } from "../src/guide.mjs";
import { goalKey, goalPrompt, shouldAskGoal } from "../src/goal.mjs";
import { draftCard, personaKey, retake, templateCard } from "../src/persona.mjs";
import { avatarKey, buildPetFile, parsePetFile } from "../src/petfile.mjs";
import { otherProject, projectsLine, switchLine } from "../src/projects.mjs";
import { reminderContext } from "../src/reminders.mjs";

const host = connectHost();
const root = document.querySelector("#root");
if (!(root instanceof HTMLElement)) throw new Error("missing root");

let mounted = false;
let projectDirectory: string | null = null;
let sessionId: string | null = null;
let goalText = "";
let workingWith = "";
let draftedGoal = "";
let goalNote: { update: (props: { text: string }) => void } | null = null;
let knownProjects: Array<{ id: string; name: string; directory: string }> = [];
let draftedNote = "";
let avatarStyle = "lorelei";
let avatarSeed = "penelope";
let avatarPath = "";
let importText = "";
let noteText = "";

const refreshGoal = async (): Promise<void> => {
  if (!goalNote) return;
  if (!sessionId) {
    goalNote.update({ text: "No session is open." });
    return;
  }
  const saved = await host.storage.get(goalKey).catch(() => undefined);
  if (!shouldAskGoal(sessionId, typeof saved === "string" ? saved : undefined)) {
    goalNote.update({ text: "This session already has a confirmed goal message." });
    return;
  }
  goalNote.update({ text: "What is the goal? What are they working with?" });
};
let kind = "pet";
let name = "";
let summary = "";
let traits = "";
let water = "off";
let focus = "off";

const pages: Record<string, HTMLElement> = {};
let currentPage: HTMLElement | null = null;
let rowEl: HTMLElement | null = null;

const page = (): HTMLElement => {
  if (!currentPage) throw new Error("no page");
  return currentPage;
};

const go = (id: string): void => {
  currentPage = pages[id] ?? null;
  rowEl = null;
};

const slot = (): HTMLElement => {
  rowEl = null;
  const node = document.createElement("div");
  page().append(node);
  return node;
};

const btn = (props: Parameters<typeof mountButton>[1]): ReturnType<typeof mountButton> => {
  if (!rowEl) {
    rowEl = document.createElement("div");
    rowEl.className = "cp-row";
    page().append(rowEl);
  }
  return mountButton(rowEl, props);
};

const errorText = (error: unknown): string => (
  error instanceof HostRequestError ? `${error.code}: ${error.message}` : String(error)
);

host.onReady((ctx) => {
  applyHostReady(ctx, document.documentElement);
  projectDirectory = ctx.directory;
  sessionId = ctx.session?.id ?? null;
  if (mounted) {
    void refreshGoal();
    return;
  }
  mounted = true;

  const header = document.createElement("div");
  header.className = "cp-header";
  const avatar = document.createElement("div");
  avatar.className = "cp-avatar";
  avatar.textContent = "P";
  const headerText = document.createElement("div");
  const heading = document.createElement("div");
  heading.className = "cp-title";
  heading.textContent = "ChamberPets";
  const subheading = document.createElement("div");
  subheading.className = "cp-muted";
  subheading.textContent = "They edit here. The service keeps files, the clock, and the floater.";
  headerText.append(heading, subheading);
  header.append(avatar, headerText);
  root.append(header);

  const safeSvg = (svgText: string): SVGElement | null => {
    const parsed = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const svg = parsed.documentElement;
    if (svg.tagName.toLowerCase() !== "svg" || parsed.querySelector("parsererror")) return null;
    for (const node of svg.querySelectorAll("script, foreignObject")) node.remove();
    for (const node of [svg, ...svg.querySelectorAll("*")]) {
      for (const attr of [...node.attributes]) {
        if (/^on/i.test(attr.name) || /javascript:/i.test(attr.value)) node.removeAttribute(attr.name);
      }
    }
    return document.importNode(svg, true) as unknown as SVGElement;
  };

  async function paintAvatar(): Promise<void> {
    try {
      const found = await host.serviceRequest({ method: "GET", path: "/avatar/current" });
      const current = (JSON.parse(found.body) as { current?: { dataBase64: string } }).current;
      if (!current) {
        avatar.textContent = (name.trim().charAt(0) || "P").toUpperCase();
        return;
      }
      const bytes = Uint8Array.from(atob(current.dataBase64), (char) => char.charCodeAt(0));
      const svg = safeSvg(new TextDecoder().decode(bytes));
      if (!svg) {
        avatar.textContent = (name.trim().charAt(0) || "P").toUpperCase();
        return;
      }
      avatar.replaceChildren(svg);
    } catch {
      avatar.textContent = (name.trim().charAt(0) || "P").toUpperCase();
    }
  }

  const topCard = document.createElement("div");
  topCard.className = "cp-card";
  root.append(topCard);

  const tabsHost = document.createElement("div");
  root.append(tabsHost);
  const tabOrder = ["pet", "face", "chat", "goal", "notes", "share"];
  for (const id of tabOrder) {
    const node = document.createElement("div");
    node.hidden = id !== "pet";
    root.append(node);
    pages[id] = node;
  }
  let activeTab = "pet";
  const tabs = mountTabs(tabsHost, {
    items: [
      { id: "pet", label: "Pet" },
      { id: "face", label: "Face" },
      { id: "chat", label: "Chat" },
      { id: "goal", label: "Goal" },
      { id: "notes", label: "Notes" },
      { id: "share", label: "Share" },
    ],
    activeId: activeTab,
    onChange: (next) => {
      activeTab = next;
      tabs.update({ activeId: activeTab });
      for (const id of tabOrder) pages[id].hidden = id !== activeTab;
    },
  });
  pages.top = topCard;
  go("top");

  const badge = mountBadge(slot(), { label: "Checking the service.", tone: "neutral" });
  const detail = mountText(slot(), { text: "" });
  const projectsNote = mountText(slot(), { text: "No project is open." });
  function paintProjects(): void {
    projectsNote.update({ text: projectsLine(knownProjects, projectDirectory) });
  }
  host.onDirectory((directory) => {
    projectDirectory = directory;
    paintProjects();
  });
  void host.onProjects((snapshot) => {
    if (snapshot.state !== "ready") return;
    knownProjects = snapshot.projects;
    paintProjects();
  }).catch(() => undefined);
  void host.listProjects().then((snapshot) => {
    if (snapshot.state !== "ready") return;
    knownProjects = snapshot.projects;
    paintProjects();
  }).catch(() => undefined);
  go("goal");
  goalNote = mountText(slot(), { text: "What is the goal? What are they working with?" });
  const goalField = mountTextField(slot(), {
    label: "Goal",
    value: goalText,
    onChange: (value) => {
      goalText = value;
      goalField.update({ value: goalText });
    },
  });
  const withField = mountTextField(slot(), {
    label: "Working with",
    value: workingWith,
    onChange: (value) => {
      workingWith = value;
      withField.update({ value: workingWith });
    },
  });
  const draftLine = mountText(slot(), { text: "" });
  btn({
    label: "Draft goal",
    onClick: () => {
      const prompt = goalPrompt(goalText, workingWith);
      if (!prompt) {
        draftLine.update({ text: "Name the finish line and what they are working with." });
        return;
      }
      void host.generate({
        system: "Write only the objective. It must stand alone.",
        prompt,
        maxOutputTokens: 200,
      }).then((result) => {
        draftedGoal = result.text.trim();
        draftLine.update({ text: draftedGoal });
      }).catch((error: unknown) => draftLine.update({ text: errorText(error) }));
    },
  });
  btn({
    label: "Confirm and send",
    variant: "default",
    onClick: () => {
      if (!sessionId || draftedGoal.length < 8) {
        draftLine.update({ text: sessionId ? "Draft the goal first." : "No session is open." });
        return;
      }
      void host.prompt({ text: draftedGoal, send: true }).then(async () => {
        await host.storage.set(goalKey, sessionId);
        draftLine.update({ text: "Sent on this session. Arm the composer target if this should keep running as a goal." });
      }).catch((error: unknown) => draftLine.update({ text: errorText(error) }));
    },
  });
  void refreshGoal();
  go("top");
  const checkBtn = btn({ label: "Check again", variant: "ghost", onClick: () => { void check(); } });

  go("pet");
  const kindSelect = mountSelect(slot(), {
    label: "Kind",
    value: kind,
    options: [
      { id: "pet", label: "Pet", hint: "An animal" },
      { id: "mate", label: "Mate", hint: "A person" },
    ],
    onChange: (next) => {
      kind = next;
      kindSelect.update({ value: kind });
    },
  });
  mountText(slot(), { text: "A mate is a person. A pet is an animal. They, never it." });
  go("face");
  mountText(slot(), { text: "Mates use the DiceBear HTTP API. Animals use animatar-cli. Generated once, cached with its license." });
  const styleField = mountTextField(slot(), {
    label: "Face style",
    value: avatarStyle,
    helper: "Mate: lorelei, personas, notionists, open-peeps. Animal: cats, dogs, bears.",
    onChange: (value) => {
      avatarStyle = value;
      styleField.update({ value: avatarStyle });
    },
  });
  const seedField = mountTextField(slot(), {
    label: "Face seed",
    value: avatarSeed,
    onChange: (value) => {
      avatarSeed = value;
      seedField.update({ value: avatarSeed });
    },
  });
  btn({
    label: "Generate face",
    onClick: () => {
      void (async () => {
        const result = await host.serviceRequest({
          method: "POST",
          path: "/avatar",
          body: JSON.stringify({ kind, style: avatarStyle.trim(), seed: avatarSeed.trim() }),
        });
        const body = JSON.parse(result.body) as { path?: string; meta?: unknown; error?: string };
        if (result.status !== 200 || !body.path) throw new Error(body.error ?? `HTTP ${result.status}`);
        avatarPath = body.path;
        if (body.meta) await host.storage.set(avatarKey, body.meta);
        detail.update({ text: `Face cached: ${body.path}` });
        await paintAvatar();
      })().catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  btn({
    label: "Show floater",
    variant: "outline",
    onClick: () => {
      if (!avatarPath) {
        detail.update({ text: "Generate a face first." });
        return;
      }
      void host.serviceRequest({
        method: "POST",
        path: "/floater/start",
        body: JSON.stringify({ facePath: avatarPath, title: name || "Pet", size: 72 }),
      }).then((result) => detail.update({ text: `Floater HTTP ${result.status}` }))
        .catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  btn({
    label: "Hide floater",
    variant: "ghost",
    onClick: () => {
      void host.serviceRequest({ method: "POST", path: "/floater/stop" })
        .then(() => detail.update({ text: "Floater hidden." }))
        .catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  go("share");
  btn({
    label: "Export pet JSON",
    variant: "ghost",
    onClick: () => {
      void (async () => {
        const found = await host.serviceRequest({ method: "GET", path: "/avatar/current" });
        const current = (JSON.parse(found.body) as { current?: { meta: Record<string, unknown>; dataBase64: string } }).current;
        if (!current) {
          detail.update({ text: "No face yet. Generate one, then export." });
          return;
        }
        const text = buildPetFile({ persona: readFields(), avatar: { ...current.meta, dataBase64: current.dataBase64 } });
        await host.writeClipboard(text);
        detail.update({ text: "Pet JSON copied. Face and license inside." });
      })().catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  const importField = mountTextField(slot(), {
    label: "Import pet JSON",
    value: importText,
    multiline: true,
    rows: 3,
    onChange: (value) => {
      importText = value;
      importField.update({ value: importText });
    },
  });
  btn({
    label: "Import pet",
    variant: "outline",
    onClick: () => {
      void (async () => {
        const parsed = parsePetFile(importText);
        if (!parsed) {
          detail.update({ text: "That is not a ChamberPets pet file." });
          return;
        }
        await host.storage.set(personaKey, parsed.persona);
        await host.storage.set(avatarKey, { kind: parsed.avatar.kind, style: parsed.avatar.style, seed: parsed.avatar.seed, license: parsed.avatar.license });
        const result = await host.serviceRequest({
          method: "POST",
          path: "/avatar/import",
          body: JSON.stringify(parsed.avatar),
        });
        const body = JSON.parse(result.body) as { path?: string; error?: string };
        if (result.status !== 200 || !body.path) throw new Error(body.error ?? `HTTP ${result.status}`);
        avatarPath = body.path;
        fill(parsed.persona);
        detail.update({ text: "Pet imported." });
        await paintAvatar();
      })().catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });

  go("pet");
  const nameField = mountTextField(slot(), {
    label: "Name",
    value: name,
    onChange: (value) => {
      name = value;
      nameField.update({ value: name });
    },
  });
  const summaryField = mountTextField(slot(), {
    label: "Sentence",
    value: summary,
    onChange: (value) => {
      summary = value;
      summaryField.update({ value: summary });
    },
  });
  const traitsField = mountTextField(slot(), {
    label: "Traits",
    value: traits,
    multiline: true,
    rows: 4,
    helper: "Traits describe them, never you.",
    onChange: (value) => {
      traits = value;
      traitsField.update({ value: traits });
    },
  });
  const waterSelect = mountSelect(slot(), {
    label: "Water hours",
    value: water,
    options: [
      { id: "off", label: "Off" },
      { id: "1", label: "1" },
      { id: "2", label: "2" },
      { id: "3", label: "3" },
    ],
    onChange: (next) => {
      water = next;
      waterSelect.update({ value: water });
    },
  });
  const focusSelect = mountSelect(slot(), {
    label: "Focus minutes",
    value: focus,
    options: [
      { id: "off", label: "Off" },
      { id: "25", label: "25" },
      { id: "50", label: "50" },
      { id: "90", label: "90" },
    ],
    onChange: (next) => {
      focus = next;
      focusSelect.update({ value: focus });
    },
  });
  const cardLine = mountText(slot(), { text: "" });
  const saveBtn = btn({ label: "Save defaults", onClick: () => { void saveDefaults(); } });
  btn({ label: "Retake, keep reminders", variant: "outline", onClick: () => { void retakeTo(false); } });
  btn({ label: "Retake, wipe reminders", variant: "destructive", onClick: () => { void retakeTo(true); } });

  const readFields = () => templateCard({
    kind,
    name,
    summary,
    traits: traits.split("\n"),
    reminders: {
      waterHours: water === "off" ? undefined : Number(water),
      focusMinutes: focus === "off" ? undefined : Number(focus),
    },
  });

  const fill = (card: ReturnType<typeof templateCard>): void => {
    kind = card.kind;
    name = card.name;
    summary = card.summary;
    traits = card.traits.join("\n");
    water = card.reminders.waterHours ? String(card.reminders.waterHours) : "off";
    focus = card.reminders.focusMinutes ? String(card.reminders.focusMinutes) : "off";
    kindSelect.update({ value: kind });
    nameField.update({ value: name });
    summaryField.update({ value: summary });
    traitsField.update({ value: traits });
    waterSelect.update({ value: water });
    focusSelect.update({ value: focus });
  };

  const showCard = (line: string): void => {
    cardLine.update({ text: line });
  };

  async function check(): Promise<void> {
    checkBtn.update({ disabled: true });
    badge.update({ label: "Checking the service.", tone: "neutral" });
    try {
      const health = await host.serviceRequest({ method: "GET", path: "/health" });
      const state = await host.serviceStatus();
      const ready = state.status === "ready" && health.status === 200;
      badge.update({
        label: ready ? "Service is ready." : `Service is ${state.status}.`,
        tone: ready ? "success" : "warning",
      });
      detail.update({ text: `HTTP ${health.status}` });
    } catch (error) {
      badge.update({ label: "Service did not answer.", tone: "error" });
      detail.update({ text: errorText(error) });
    } finally {
      checkBtn.update({ disabled: false });
    }
  }

  async function saveDefaults(): Promise<void> {
    const defaults = readFields();
    saveBtn.update({ loading: true });
    try {
      await host.storage.set(personaKey, defaults);
      showCard(`template: ${defaults.summary}`);
      const drafted = await draftCard(defaults, async (prompt) => (await host.generate({ prompt, maxOutputTokens: 400 })).text);
      await host.storage.set(personaKey, drafted.card);
      fill(drafted.card);
      showCard(`${drafted.source}: ${drafted.card.summary}`);
    } catch (error) {
      detail.update({ text: errorText(error) });
    } finally {
      saveBtn.update({ loading: false });
    }
  }

  async function retakeTo(wipe: boolean): Promise<void> {
    const next = retake(readFields(), wipe);
    fill(next);
    await host.storage.set(personaKey, next);
    showCard(`template: ${next.summary}`);
  }

  go("chat");
  let question = "";
  let replyText = "";
  const askField = mountTextField(slot(), {
    label: "Ask them",
    value: question,
    multiline: true,
    rows: 3,
    helper: "OpenChamber, harness, and agent questions read the docs first.",
    onChange: (value) => {
      question = value;
      askField.update({ value: question });
    },
  });
  const reply = mountText(slot(), { text: "" });
  const askBtn = btn({ label: "Ask", onClick: () => { void ask(); } });
  const openBtn = btn({
    label: "Open the doc",
    variant: "outline",
    disabled: true,
    onClick: () => { void host.openUrl(docUrl(docPathFor(question))); },
  });
  const chatBtn = btn({
    label: "Put the step in chat",
    variant: "ghost",
    disabled: true,
    onClick: () => { void host.compose({ text: replyText, mode: "replace" }); },
  });
  let speakingNow = false;
  btn({
    label: "Find a skill on skills.sh",
    variant: "ghost",
    onClick: () => { void host.openUrl(SKILLS_SH_URL); },
  });
  btn({
    label: "Find an MCP server",
    variant: "ghost",
    onClick: () => { void host.openUrl(MCP_MARKETS[0].url); },
  });
  const speakBtn = btn({
    label: "Speak reply",
    variant: "outline",
    onClick: () => {
      void (async () => {
        if (speakingNow) {
          await host.serviceRequest({ method: "POST", path: "/speak/stop" });
          speakingNow = false;
          speakBtn.update({ label: "Speak reply" });
          return;
        }
        if (!replyText) {
          detail.update({ text: "Ask first. Then they can say the reply." });
          return;
        }
        const result = await host.serviceRequest({
          method: "POST",
          path: "/speak",
          body: JSON.stringify({ text: replyText.slice(0, 500) }),
        });
        if (result.status !== 200) throw new Error(`say ${result.status}`);
        speakingNow = true;
        speakBtn.update({ label: "Stop speaking" });
      })().catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });

  async function ask(): Promise<void> {
    const text = question.trim();
    if (!text) return;
    const other = otherProject(text, knownProjects, projectDirectory);
    if (other) {
      replyText = switchLine(other);
      reply.update({ text: replyText });
      openBtn.update({ disabled: false });
      chatBtn.update({ disabled: false });
      return;
    }
    const skillLine = skillSearchLine(text);
    if (skillLine) {
      replyText = skillLine;
      reply.update({ text: skillLine });
      openBtn.update({ disabled: false });
      chatBtn.update({ disabled: false });
      return;
    }
    const mcpLine = mcpSearchLine(text);
    if (mcpLine) {
      replyText = mcpLine;
      reply.update({ text: mcpLine });
      openBtn.update({ disabled: false });
      chatBtn.update({ disabled: false });
      return;
    }
    const local = localReply(text);
    if (local) {
      replyText = local;
      reply.update({ text: local });
      openBtn.update({ disabled: true });
      chatBtn.update({ disabled: false });
      return;
    }
    askBtn.update({ loading: true });
    try {
      let excerpt = "";
      let url = "";
      let hits = "";
      if (projectDirectory) {
        const found = await host.serviceRequest({
          method: "GET",
          path: "/knowledge/search",
          query: { q: text.slice(0, 200), d: projectDirectory ?? "" },
        });
        const parsed = JSON.parse(found.body) as { hits?: Array<{ source: string; text: string }> };
        hits = (parsed.hits ?? []).map((hit) => `${hit.source}: ${hit.text}`).join("\n").slice(0, 4000);
      }
      if (shouldCheckDocs(text)) {
        const result = await host.serviceRequest({ method: "GET", path: "/guide", query: { q: text.slice(0, 500) } });
        const body = JSON.parse(result.body) as { guide?: { excerpt?: string; url?: string } };
        excerpt = body.guide?.excerpt ?? "";
        url = body.guide?.url ?? "";
        if (!excerpt) throw new Error("docs did not answer");
      }
      const drafted = await host.generate({
        system: "You are the pet. Use they, never it. Recommend only from the docs excerpt. If the excerpt lacks the step, say you do not know. Do not invent a setting.",
        prompt: `${hits ? `Project knowledge:\n${hits}\n` : ""}${reminderContext(text) ? `Reminder ideas you can offer:\n${reminderContext(text)}\n` : ""}${excerpt ? `Docs ${url}\n${excerpt}\n` : ""}Question: ${text}`,
        maxOutputTokens: 400,
      });
      replyText = drafted.text;
      reply.update({ text: drafted.text });
      openBtn.update({ disabled: !url });
      chatBtn.update({ disabled: false });
    } catch (error) {
      reply.update({ text: errorText(error) });
    } finally {
      askBtn.update({ loading: false });
    }
  }

  go("notes");
  const noteField = mountTextField(slot(), {
    label: "Note",
    value: noteText,
    multiline: true,
    rows: 2,
    helper: "The agent saves notes and plans with the Project knowledge tool.",
    onChange: (value) => {
      noteText = value;
      noteField.update({ value: noteText });
    },
  });
  const noteLine = mountText(slot(), { text: "" });
  btn({
    label: "Put note in chat",
    variant: "outline",
    onClick: () => {
      const text = noteText.trim() || draftedNote;
      if (!text) {
        noteLine.update({ text: "Write a note first." });
        return;
      }
      void host.compose({
        text: `Save this in Project knowledge for the open project: ${text}`,
        mode: "replace",
      }).catch((error: unknown) => noteLine.update({ text: errorText(error) }));
    },
  });
  btn({
    label: "Update plan steps in chat",
    variant: "ghost",
    onClick: () => {
      void host.compose({
        text: "Update the open plan in Project knowledge: tick the ## Steps items that are done and note what remains.",
        mode: "replace",
      }).catch((error: unknown) => noteLine.update({ text: errorText(error) }));
    },
  });

  async function draftNote(): Promise<void> {
    if (!sessionId || draftedGoal.length < 8) return;
    const saved = await host.storage.get(goalKey).catch(() => undefined);
    if (saved !== sessionId) return;
    const drafted = await host.generate({
      system: "Write one short note line for Project knowledge. Use they. No chat text.",
      prompt: `Goal: ${draftedGoal}\nWorking with: ${workingWith}\nTurn finished. Draft the progress note.`,
      maxOutputTokens: 120,
    }).catch(() => null);
    if (!drafted) return;
    draftedNote = drafted.text.trim();
    noteLine.update({ text: draftedNote });
    void host.toast({ kind: "info", message: "Note drafted. Put it in chat to save it in Project knowledge." });
  }
  host.onSessionLifecycle((event) => {
    if (event.phase !== "completed") return;
    void draftNote();
  });

  let lastNotice: string | null = null;
  host.onSession((session) => {
    const notice = contextNotice(session?.context?.tokens, session?.context?.limit);
    if (notice === lastNotice) return;
    lastNotice = notice;
    const line = contextLine(notice);
    if (!line) return;
    badge.update({ label: line, tone: notice === "red" ? "error" : "warning" });
    void host.toast({ kind: notice === "red" ? "error" : "info", message: line });
  });

  go("chat");
  btn({
    label: "Ask for other avenues",
    variant: "outline",
    onClick: () => {
      void (async () => {
        const prompt = question.trim() || "Explore other avenues for this task.";
        const drafted = await host.generate({
          system: "Use they. Draft three short avenues. Do not pick a model. Tell the person to open Run on several models.",
          prompt,
          maxOutputTokens: 300,
        });
        await host.compose({
          text: `Run on several models, from the composer picker.\n${drafted.text}`,
          mode: "replace",
        });
      })().catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  go("notes");
  btn({
    label: "Refresh knowledge",
    variant: "outline",
    onClick: () => {
      if (!projectDirectory) {
        detail.update({ text: "No project is open." });
        return;
      }
      void host.serviceRequest({
        method: "POST",
        path: "/knowledge/refresh",
        body: JSON.stringify({ directory: projectDirectory }),
      }).then((result) => detail.update({ text: `Knowledge ${result.status}` }))
        .catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });
  btn({
    label: "Open walkthrough",
    variant: "ghost",
    onClick: () => {
      void host.openWalkthrough({ base: "main" }).catch((error: unknown) => detail.update({ text: errorText(error) }));
    },
  });

  void check();
  void paintAvatar();
  void host.storage.get(personaKey).then((stored) => {
    if (stored && typeof stored === "object") {
      fill(templateCard(stored));
      void paintAvatar();
    }
  }).catch(() => undefined);
});
