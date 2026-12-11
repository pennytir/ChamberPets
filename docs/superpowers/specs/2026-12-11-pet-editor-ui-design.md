# Pet editor UI

## Intent

The panel edits one pet with OpenChamber's own controls. A person is a mate. An animal is a pet. Both use they.

## Goals

- Replace hand-built panel controls with `@openchamber/sdk/ui`.
- Kind is a host select: Mate or Pet. Helper text: a mate is a person, a pet is an animal.
- Name, sentence, and traits stay editable. Save still writes defaults before any model draft.
- Retake keeps reminder seeds unless wipe is chosen. Those actions are host buttons.

## Non-goals

- No ChamberPets component kit.
- No face generator, cache, or JSON import in this slice.
- No invented quiz questions.
- No floater launch.

## Constraints

- Panel sandbox is allow-scripts only. No localhost fetch. No `window.open`.
- Do not call the product Mate.
- Do not use it for the pet.
- Copyright (c) 2026 Penelope Rose. MIT.

## Approaches

1. Host UI only. Kind is `mountSelect`. Matches OpenChamber. Chosen.
2. A local KindCard kit. Rejected. It would drift from the host theme.

## Builder calls

- Import mounts from `@openchamber/sdk/ui`. Keep `connectHost` and `applyHostReady`.
- Kind values stay `mate` and `pet`. Labels are Mate and Pet.
- Persona key stays `chamberpets.persona`.
- Water and focus stay host selects, off or the settled choices: water 1, 2, 3; focus 25, 50, 90.
