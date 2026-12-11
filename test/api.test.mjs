import assert from "node:assert/strict";
import test from "node:test";

import { PET_RAM_MAX, readPetContribution, visiblePets } from "../src/index.ts";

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

test("the ram cap is 8 MB", () => {
  assert.equal(PET_RAM_MAX, 8 * 1024 * 1024);
});
