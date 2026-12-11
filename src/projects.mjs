// Copyright (c) 2026 Penelope Rose. MIT License.

export const activeProject = (projects, directory) => (
  (projects ?? []).find((project) => project.directory === directory) ?? null
);

export const mentionedProject = (text, projects) => {
  const lower = String(text).toLowerCase();
  const named = (projects ?? [])
    .filter((project) => project.name && lower.includes(project.name.toLowerCase()))
    .sort((left, right) => right.name.length - left.name.length);
  return named[0] ?? null;
};

export const otherProject = (text, projects, directory) => {
  const found = mentionedProject(text, projects);
  return found && found.directory !== directory ? found : null;
};

export const switchLine = (project) => (
  `That is ${project.name}. Pick ${project.name} in the sidebar to switch. Sessions, git, and notes follow the open project.`
);

export const projectsLine = (projects, directory) => {
  const active = activeProject(projects, directory);
  if (!active) return "No project is open.";
  const names = (projects ?? []).map((project) => project.name).join(", ");
  return `Open project: ${active.name}. Projects: ${names}.`;
};
