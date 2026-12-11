// Copyright (c) 2026 Penelope Rose. MIT License.

export const DOC_ORIGIN = "https://docs.openchamber.dev";

const PAGES = [
  ["workflow", "/workflows/"],
  ["repository", "/repository-config/"],
  ["multi-run", "/multi-run/"],
  ["parallel", "/multi-run/"],
  ["walkthrough", "/walkthrough/"],
  ["permission", "/permissions/"],
  ["routing", "/auto-model-routing/"],
  ["context", "/context/"],
  ["in work", "/sessions-in-work/"],
  ["chats", "/chats/"],
  ["goal", "/session-goals/"],
  ["knowledge", "/notes-todos-plans/"],
  ["notes", "/notes-todos-plans/"],
  ["project", "/projects/"],
  ["git", "/git/"],
  ["mcp", "/mcp/"],
  ["catalog", "/skills-catalog/"],
  ["skill", "/skills/"],
  ["classification", "/classification-providers/"],
  ["provider", "/providers/"],
  ["integration", "/integrations/"],
  ["theme", "/themes/"],
  ["notification", "/notifications/"],
  ["voice", "/voice/"],
  ["icon", "/project-icons/"],
  ["usage", "/usage/"],
  ["quota", "/usage/"],
  ["chat", "/chat-input/"],
];

export const mentionsHost = (text) => /\b(openchamber|harness|agents?)\b/i.test(String(text));

export const docPathFor = (text) => {
  const lower = String(text).toLowerCase();
  return PAGES.find(([word]) => lower.includes(word))?.[1] ?? "/";
};

export const shouldCheckDocs = (text) => mentionsHost(text) || docPathFor(text) !== "/";

export const docUrl = (path) => {
  if (path !== "/" && !PAGES.some(([, page]) => page === path)) throw new Error("doc path is not allowlisted");
  return `${DOC_ORIGIN}${path}`;
};

export const localReply = (text, random = Math.random) => {
  const line = String(text).trim();
  if (/\bcoin\b/i.test(line)) return random() < 0.5 ? "Heads." : "Tails.";
  if (/\bjoke\b/i.test(line)) return "Jokes are not shipped.";
  return null;
};

export const readGuide = async (text, fetchImpl = fetch) => {
  if (!shouldCheckDocs(text)) return null;
  const path = docPathFor(text);
  const url = docUrl(path);
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`docs ${response.status}`);
  const body = String(await response.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return { url, path, excerpt: body.slice(0, 2500) };
};
