# ChamberPets

Pet API. A pet is its own process. It is not the extension panel, not a Work Status row, and not a popover.

```json
"pet": { "face": "assets/penny.svg", "title": "Penny", "size": 72 }
```

`face` is a package `.svg` or `.png`. `size` is 48 to 72 CSS pixels. `readPetContribution` rejects anything else.

`petIsolated` is true only when the pet pid and the panel pid are different. `petLaunch` names `chamberpets-pet`. That process floats above the OpenChamber window and clamps every move to that window. It hides when the window is gone. The panel iframe cannot start it.

No iframe. No timer. Heap budget for placement is under 8 KiB per 100,000 calls. The cap for one pet is 8 MB.
