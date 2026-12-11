// Copyright (c) 2026 Penelope Rose. MIT License.

export const DOC_ORIGIN = "https://docs.openchamber.dev";

// Every English docs page, scraped from the site nav on 2026-12-11.
export const DOC_PAGES = [
  "/",
  "/agent-control-tool/",
  "/agent-pages/",
  "/auto-model-routing/",
  "/chat-input/",
  "/chats/",
  "/classification-providers/",
  "/connect-devices/",
  "/context/",
  "/desktop-browser/",
  "/desktop-tunnels/",
  "/environment/",
  "/extensions/",
  "/git/",
  "/git-identities/",
  "/github/",
  "/install/",
  "/integrations/",
  "/issues-and-prs/",
  "/leads/",
  "/magic-prompts/",
  "/mcp/",
  "/mobile/",
  "/move-session-to-machine/",
  "/multi-run/",
  "/notes-todos-plans/",
  "/notifications/",
  "/opencode-server/",
  "/permissions/",
  "/preview/",
  "/private-relay/",
  "/project-actions/",
  "/project-icons/",
  "/projects/",
  "/projects-on-machines/",
  "/providers/",
  "/quickstart/",
  "/remote-instances/",
  "/repository-config/",
  "/reverse-proxy/",
  "/scheduled-tasks/",
  "/sdk/",
  "/sdk/example/",
  "/sdk/host/",
  "/sdk/model-provider/",
  "/sdk/ui/",
  "/security/",
  "/session-goals/",
  "/sessions-in-work/",
  "/sidebar/",
  "/skills/",
  "/skills-catalog/",
  "/ssh-hosts-proxying/",
  "/themes/",
  "/troubleshooting/",
  "/troubleshooting/opencode-connection/",
  "/troubleshooting/remote-access/",
  "/troubleshooting/worktrees-git/",
  "/tunnels/",
  "/updates/",
  "/usage/",
  "/voice/",
  "/walkthrough/",
  "/workflows/",
  "/worktrees/",
];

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

const slugHit = (text) => {
  const lower = String(text).toLowerCase();
  const hits = DOC_PAGES
    .filter((page) => page !== "/")
    .map((page) => ({ page, parts: page.replace(/\//g, " ").trim().split(" ").pop().split("-") }))
    .filter(({ parts }) => parts.every((part) => lower.includes(part)))
    .sort((left, right) => right.parts.length - left.parts.length || right.page.length - left.page.length);
  return hits[0]?.page ?? "/";
};

export const docPathFor = (text) => {
  const lower = String(text).toLowerCase();
  return PAGES.find(([word]) => lower.includes(word))?.[1] ?? slugHit(text);
};

export const shouldCheckDocs = (text) => mentionsHost(text) || docPathFor(text) !== "/";

export const docUrl = (path) => {
  if (!DOC_PAGES.includes(path)) throw new Error("doc path is not allowlisted");
  return `${DOC_ORIGIN}${path}`;
};

export const SKILLS_SH_URL = "https://www.skills.sh/";

export const skillSearchLine = (text) => {
  const lower = String(text).toLowerCase();
  if (!/\bskills?\b/.test(lower) || !/\b(find|search|import|install|missing|no skill|look)\b/.test(lower)) return null;
  return "No fitting skill installed? Search https://www.skills.sh/ for an owner/repo skill. Import it in OpenChamber at Settings → Skills → Catalog: add the repo as a source, then install it. Project scope is temporary — delete it after the task. Personal scope stays. Or run `npx skills add <owner/repo>` for OpenCode. Say temporary or keep.";
};

export const MCP_MARKETS = [
  { name: "MCP Market", url: "https://mcpmarket.com/" },
  { name: "MCP Servers", url: "https://mcpservers.org/" },
  { name: "SafeMCP", url: "https://safemcp.info/" },
];

export const mcpSearchLine = (text) => {
  const lower = String(text).toLowerCase();
  if (!/\bmcp\b/.test(lower) || !/\b(find|search|add|install|server|task)\b/.test(lower)) return null;
  const markets = MCP_MARKETS.map((market) => market.url).join(", ");
  return `Search an MCP market for the server: ${markets}. Add it in Settings → MCP as a local command or a remote URL. Project scope is temporary — turn it off or remove it after the task. Personal scope stays. Check SafeMCP before you trust a server.`;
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
