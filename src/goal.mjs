// Copyright (c) 2026 Penelope Rose. MIT License.

export const goalKey = "chamberpets.goalSession";

export const shouldAskGoal = (sessionId, savedId) => (
  typeof sessionId === "string" && sessionId.length > 0 && sessionId !== savedId
);

export const goalPrompt = (goal, workingWith) => {
  const objective = String(goal ?? "").trim();
  const withWhat = String(workingWith ?? "").trim();
  if (objective.length < 8 || withWhat.length < 2) return null;
  return `Goal: ${objective}\nWorking with: ${withWhat}\nWrite one self-contained objective. Someone who has not seen the chat must know what finished looks like. Use they. Do not say continue or fix it.`;
};
