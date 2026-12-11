// Copyright (c) 2026 Penelope Rose. MIT License.

export const contextNotice = (tokens, limit) => {
  if (!Number.isFinite(tokens) || !Number.isFinite(limit) || limit <= 0) return null;
  const used = tokens / limit;
  if (used >= 0.9) return "red";
  if (used >= 0.75) return "yellow";
  return null;
};

export const contextLine = (notice) => {
  if (notice === "red") return "Context is nearly full. Start a fresh session.";
  if (notice === "yellow") return "Context is getting full.";
  return "";
};
