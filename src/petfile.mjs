// Copyright (c) 2026 Penelope Rose. MIT License.

import { templateCard } from "./persona.mjs";

export const avatarKey = "chamberpets.avatar";

const BASE64 = /^[A-Za-z0-9+/=\s]+$/;

export const buildPetFile = ({ persona, avatar }) => JSON.stringify({
  app: "chamberpets",
  version: 1,
  persona: templateCard(persona ?? {}),
  avatar: {
    kind: avatar?.kind === "mate" ? "mate" : "pet",
    style: avatar?.style ?? "",
    seed: avatar?.seed ?? "",
    license: avatar?.license ?? "",
    data: avatar?.dataBase64 ?? "",
  },
});

export const parsePetFile = (text) => {
  let raw;
  try {
    raw = JSON.parse(String(text));
  } catch {
    return null;
  }
  if (raw?.app !== "chamberpets" || raw?.version !== 1 || !raw.avatar || typeof raw.avatar.data !== "string") return null;
  if (!BASE64.test(raw.avatar.data) || raw.avatar.data.length > 2_800_000) return null;
  const bytes = Buffer.from(raw.avatar.data, "base64");
  if (bytes.length < 1 || bytes.length > 2_000_000 || !bytes.toString("utf8", 0, 200).includes("<svg")) return null;
  return {
    persona: templateCard(raw.persona ?? {}),
    avatar: {
      kind: raw.avatar.kind === "mate" ? "mate" : "pet",
      style: String(raw.avatar.style ?? ""),
      seed: String(raw.avatar.seed ?? ""),
      license: String(raw.avatar.license ?? ""),
      dataBase64: raw.avatar.data,
    },
  };
};
