import assert from "node:assert/strict";
import test from "node:test";

import { DOC_PAGES, MCP_MARKETS, SKILLS_SH_URL, docPathFor, docUrl, localReply, mcpSearchLine, readGuide, shouldCheckDocs, skillSearchLine } from "../src/guide.mjs";

test("a host mention checks docs before a reply", async () => {
  const calls = [];
  const guide = await readGuide("what can an agent do in openchamber", async (url) => {
    calls.push(url);
    return { ok: true, text: async () => "<h1>Agents</h1><p>Use Settings.</p>" };
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0], "https://docs.openchamber.dev/");
  assert.match(guide.excerpt, /Use Settings/);
});

test("context beats a bare agent mention", async () => {
  const guide = await readGuide("the agent context is getting full", async (url) => {
    assert.equal(url, "https://docs.openchamber.dev/context/");
    return { ok: true, text: async () => "yellow around three-quarters" };
  });
  assert.equal(guide.path, "/context/");
});

test("a workflow question comes from the workflows page", async () => {
  const guide = await readGuide("when should I use a workflow to review every changed file", async (url) => {
    assert.equal(url, "https://docs.openchamber.dev/workflows/");
    return { ok: true, text: async () => "many similar pieces, or a job that repeats" };
  });
  assert.equal(guide.path, "/workflows/");
});

test("repository config comes from its own page", async () => {
  const guide = await readGuide("what repository config can I commit for this project", async (url) => {
    assert.equal(url, "https://docs.openchamber.dev/repository-config/");
    return { ok: true, text: async () => ".openchamber/project.json" };
  });
  assert.equal(guide.path, "/repository-config/");
});

test("a missing skill sends them to skills.sh with a temporary option", () => {
  const line = skillSearchLine("find a skill to review pull requests");
  assert.match(line, /skills\.sh/);
  assert.match(line, /temporary/);
  assert.match(line, /npx skills add/);
  assert.equal(SKILLS_SH_URL, "https://www.skills.sh/");
  assert.equal(skillSearchLine("hello"), null);
});

test("an mcp task search names all three markets", () => {
  const line = mcpSearchLine("find an mcp server for postgres");
  assert.match(line, /mcpmarket\.com/);
  assert.match(line, /mcpservers\.org/);
  assert.match(line, /safemcp\.info/);
  assert.match(line, /temporary/);
  assert.equal(MCP_MARKETS.length, 3);
  assert.equal(mcpSearchLine("hello"), null);
});

test("mcp still comes from the mcp page", async () => {
  const guide = await readGuide("add an mcp server for the agent", async (url) => {
    assert.equal(url, "https://docs.openchamber.dev/mcp/");
    return { ok: true, text: async () => "Settings → MCP" };
  });
  assert.equal(guide.path, "/mcp/");
});

test("a plain hello does not fetch docs", async () => {
  assert.equal(shouldCheckDocs("hello"), false);
  assert.equal(await readGuide("hello", async () => { throw new Error("fetched"); }), null);
});

test("every docs page is allowlisted and routable", () => {
  assert.ok(DOC_PAGES.length >= 62);
  for (const page of ["/scheduled-tasks/", "/worktrees/", "/sdk/host/", "/remote-instances/", "/leads/"]) {
    assert.ok(DOC_PAGES.includes(page), page);
    assert.equal(docUrl(page), `https://docs.openchamber.dev${page}`);
  }
  assert.equal(docPathFor("how do scheduled tasks work"), "/scheduled-tasks/");
  assert.equal(docPathFor("run agents on remote instances"), "/remote-instances/");
  assert.equal(docPathFor("plain hello"), "/");
});

test("only the docs origin is allowlisted", () => {
  assert.equal(docUrl("/mcp/"), "https://docs.openchamber.dev/mcp/");
  assert.throws(() => docUrl("/evil/"));
});

test("coin and joke stay local", () => {
  assert.equal(localReply("flip a coin", () => 0), "Heads.");
  assert.equal(localReply("tell a joke"), "Jokes are not shipped.");
});
