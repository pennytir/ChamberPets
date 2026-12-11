// Copyright (c) 2026 Penelope Rose. MIT License.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const TEXT = /\.(md|txt|ts|js|mjs|json|swift|py|html)$/i;

export const indexPath = (dataDir, directory) => {
  const root = projectDir(directory);
  if (!root) return join(dataDir, "knowledge.json");
  const hash = createHash("sha1").update(root).digest("hex").slice(0, 12);
  return join(dataDir, `knowledge-${hash}.json`);
};

export const projectDir = (value) => {
  if (typeof value !== "string" || !value.startsWith("/") || value.includes("\0") || value.split("/").includes("..")) return null;
  return value;
};

export const searchChunks = (chunks, query) => {
  const words = String(query).toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  if (words.length === 0) return [];
  return chunks
    .map((chunk) => ({ ...chunk, score: words.filter((word) => chunk.text.toLowerCase().includes(word)).length }))
    .filter((chunk) => chunk.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 5);
};

const run = (command, args) => new Promise((resolve, reject) => {
  execFile(command, args, { timeout: 8000, maxBuffer: 1_000_000 }, (error, stdout) => {
    if (error) reject(error);
    else resolve(String(stdout));
  });
});

export const refreshIndex = async (directory, dataDir, git = run) => {
  const root = projectDir(directory);
  if (!root) throw new Error("project directory is not absolute");
  const log = await git("git", ["-C", root, "log", "-n", "20", "--pretty=format:%h %s"]);
  const listed = await git("git", ["-C", root, "ls-files"]);
  const paths = listed.split("\n").filter((path) => TEXT.test(path)).slice(0, 15);
  const files = [];
  for (const path of paths) {
    try {
      const text = await readFile(join(root, path), "utf8");
      files.push({ path, text: text.slice(0, 2000) });
    } catch {
      // skip unreadable or binary files
    }
  }
  const index = {
    directory: root,
    updated: Date.now(),
    chunks: [{ source: "git", text: log.slice(0, 4000) }, ...files.map((file) => ({ source: file.path, text: file.text }))],
  };
  if (dataDir) {
    await mkdir(dataDir, { recursive: true });
    const path = indexPath(dataDir, root);
    const temp = `${path}.tmp`;
    await writeFile(temp, JSON.stringify(index));
    await rename(temp, path);
  }
  return index;
};

export const readIndex = async (dataDir, directory = "") => {
  if (!dataDir) return null;
  const path = indexPath(dataDir, directory);
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    await rename(path, `${path}.bak-${Date.now()}`).catch(() => undefined);
    return null;
  }
};
