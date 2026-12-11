// Copyright (c) 2026 Penelope Rose. MIT License.

import { execFile } from "node:child_process";
import { access, mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const SEED = /^[A-Za-z0-9_-]{1,64}$/;
const STYLE = /^[a-z][a-z0-9-]{0,39}$/;

const fail = (code, message) => Object.assign(new Error(message), { code });

const run = (command, args) => new Promise((resolve, reject) => {
  execFile(command, args, { timeout: 30000, maxBuffer: 4_000_000 }, (error, stdout) => {
    if (error) reject(error);
    else resolve(String(stdout));
  });
});

const DICEBEAR_API = "https://api.dicebear.com/11.x";

const MATE_LICENSES = {
  "lorelei": "CC0 1.0 (Lisa Wischofsky)",
  "personas": "CC BY 4.0 (Draftbit)",
  "notionists": "CC0 1.0 (Zoish)",
  "micah": "CC BY 4.0 (Micah Lanier)",
  "open-peeps": "CC0 1.0 (Pablo Stanley)",
  "avataaars": "Free for personal and commercial use (Pablo Stanley)",
};

export const dicebearUrl = (style, seed) => `${DICEBEAR_API}/${style}/svg?seed=${encodeURIComponent(seed)}`;

export const avatarFileName = (kind, style, seed) => `avatar-${kind}-${style}-${seed}.svg`;

export const licenseFor = (kind, style) => (
  kind === "mate"
    ? `DiceBear ${style} style: ${MATE_LICENSES[style] ?? "license per the DiceBear style page"}`
    : "Animatar license, recorded at generation"
);

export const generateAvatar = async ({ kind, style, seed, dataDir, execImpl = run, fetchImpl = fetch }) => {
  if (kind !== "mate" && kind !== "pet") throw fail("bad-kind", "kind must be mate or pet");
  if (!STYLE.test(style ?? "")) throw fail("bad-style", "style must be lowercase words and hyphens");
  if (!SEED.test(seed ?? "")) throw fail("bad-seed", "seed must be 1 to 64 letters, digits, _ or -");
  if (!dataDir) throw fail("no-data-dir", "service data dir is not set");
  await mkdir(dataDir, { recursive: true });
  const path = join(dataDir, avatarFileName(kind, style, seed));
  const meta = { kind, style, seed, source: kind === "mate" ? "DiceBear HTTP API" : "animatar-cli", license: licenseFor(kind, style), file: avatarFileName(kind, style, seed) };
  try {
    await access(path);
    return { path, cached: true, meta };
  } catch {
    // generate once, then cache
  }
  let svg;
  if (kind === "pet") {
    try {
      svg = await execImpl("animatar-cli", [seed]);
    } catch {
      throw fail("animatar-missing", "animatar-cli is not installed; an animal face cannot be drawn by DiceBear");
    }
  } else {
    let response;
    try {
      response = await fetchImpl(dicebearUrl(style, seed));
    } catch {
      throw fail("dicebear-unavailable", "the DiceBear HTTP API could not be reached");
    }
    if (!response.ok) throw fail("dicebear-unavailable", `the DiceBear HTTP API answered ${response.status}`);
    svg = String(await response.text());
  }
  if (typeof svg !== "string" || !svg.includes("<svg")) throw fail("bad-svg", "generator did not return an SVG");
  const temp = `${path}.tmp`;
  await writeFile(temp, svg);
  await rename(temp, path);
  const metaPath = `${path}.json`;
  await writeFile(`${metaPath}.tmp`, JSON.stringify(meta));
  await rename(`${metaPath}.tmp`, metaPath);
  return { path, cached: false, meta };
};

export const writeAvatarFile = async ({ kind, style, seed, license, dataBase64, dataDir }) => {
  if (kind !== "mate" && kind !== "pet") throw fail("bad-kind", "kind must be mate or pet");
  if (!STYLE.test(style ?? "") || !SEED.test(seed ?? "")) throw fail("bad-avatar", "bad style or seed");
  const bytes = Buffer.from(String(dataBase64 ?? ""), "base64");
  if (bytes.length < 1 || bytes.length > 2_000_000 || !bytes.toString("utf8", 0, 200).includes("<svg")) {
    throw fail("bad-avatar", "avatar data must be an SVG under 2 MB");
  }
  await mkdir(dataDir, { recursive: true });
  const path = join(dataDir, avatarFileName(kind, style, seed));
  const temp = `${path}.tmp`;
  await writeFile(temp, bytes);
  await rename(temp, path);
  const meta = { kind, style, seed, source: kind === "mate" ? "DiceBear HTTP API" : "animatar-cli", license: String(license ?? licenseFor(kind, style)).slice(0, 300), file: avatarFileName(kind, style, seed) };
  const metaPath = `${path}.json`;
  await writeFile(`${metaPath}.tmp`, JSON.stringify(meta));
  await rename(`${metaPath}.tmp`, metaPath);
  return { path, meta };
};

export const latestAvatar = async (dataDir) => {
  if (!dataDir) return null;
  let names;
  try {
    names = await readdir(dataDir);
  } catch {
    return null;
  }
  const sidecars = names.filter((name) => name.startsWith("avatar-") && name.endsWith(".svg.json"));
  if (sidecars.length === 0) return null;
  sidecars.sort();
  const meta = JSON.parse(await readFile(join(dataDir, sidecars[sidecars.length - 1]), "utf8"));
  const data = await readFile(join(dataDir, meta.file), "utf8");
  return { meta, dataBase64: Buffer.from(data, "utf8").toString("base64"), path: join(dataDir, meta.file) };
};
