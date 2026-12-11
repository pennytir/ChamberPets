// Copyright (c) 2026 Penelope Rose. MIT License.

export const requestedCapabilities = (contributes) => {
  const named = Array.isArray(contributes?.capabilities) ? contributes.capabilities : [];
  const caps = named.filter((name) => name !== "service");
  if (contributes?.service) caps.push("service");
  if (contributes?.skills) caps.push("skills");
  return caps;
};
