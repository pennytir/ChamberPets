import assert from "node:assert/strict";
import test from "node:test";

import { otherProject, projectsLine, switchLine } from "../src/projects.mjs";

const projects = [
  { id: "1", name: "ChamberPets", directory: "/Users/pen/dev/ChamberPets" },
  { id: "2", name: "MadChamber", directory: "/Users/pen/dev/MadChamber" },
];

test("a question about another project asks for a sidebar switch", () => {
  const found = otherProject("how does the MadChamber board work", projects, "/Users/pen/dev/ChamberPets");
  assert.equal(found.name, "MadChamber");
  assert.match(switchLine(found), /sidebar/);
  assert.equal(otherProject("how does ChamberPets work", projects, "/Users/pen/dev/ChamberPets"), null);
});

test("the open project is the one the directory names", () => {
  assert.match(projectsLine(projects, "/Users/pen/dev/MadChamber"), /Open project: MadChamber/);
  assert.equal(projectsLine(projects, null), "No project is open.");
});
