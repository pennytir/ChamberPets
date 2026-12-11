import assert from "node:assert/strict";
import test from "node:test";

import { PET_PROCESS, PET_RAM_MAX, collapsePanel, petIsolated, petLaunch, popOut, readPetContribution, visiblePets } from "../src/index.ts";

test("a pet contribution is a face, not a page", () => {
  assert.deepEqual(readPetContribution({ face: "assets/penny.svg", title: "Penny", size: 72 }), {
    face: "assets/penny.svg",
    title: "Penny",
    size: 72,
  });
  assert.equal(readPetContribution({ face: "../penny.svg" }), null);
  assert.equal(readPetContribution({ face: "pet/index.html" }), null);
  assert.equal(readPetContribution({ face: "assets/penny.svg", size: 160 }), null);
});

test("closing the panel does not drop the pets", () => {
  const pets = [{ face: "assets/penny.svg", title: "Penny", size: 72 }];
  assert.equal(visiblePets({ pets, panelOpen: true }), pets);
  assert.equal(visiblePets({ pets, panelOpen: false }), pets);
});

test("pop out closes the panel and opens the modal, and collapse leaves the modal open", () => {
  const pets = [{ face: "assets/penny.svg", title: "Penny", size: 72 }];
  const opened = popOut({ open: false, panelOpen: true, pets });
  assert.deepEqual(opened, { open: true, panelOpen: false, pets });
  const collapsed = collapsePanel(opened);
  assert.equal(collapsed.open, true);
  assert.equal(collapsed.panelOpen, false);
  assert.equal(collapsed.pets, pets);
});

test("the pet process is not the panel process", () => {
  assert.equal(petIsolated(10, 10), false);
  assert.equal(petIsolated(10, 22), true);
  assert.equal(petLaunch("assets/penny.png", { face: "assets/penny.svg", title: "Penny", size: 72 })[0], "chamberpets-pet");
  assert.equal(PET_PROCESS, "pet");
});

test("the ram cap is 8 MB", () => {
  assert.equal(PET_RAM_MAX, 8 * 1024 * 1024);
});
