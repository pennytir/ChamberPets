# ChamberPets

Pet API. A pet is a face the host paints on its own layer. It is not an extension panel, not a Work Status row, and not a popover.

```json
"pet": { "face": "assets/penny.svg", "title": "Penny", "size": 72 }
```

`face` is a package `.svg` or `.png`. `size` is 48 to 72 CSS pixels. `readPetContribution` rejects anything else.

`visiblePets` returns the same pets whether the panel is open or closed. The host mounts the layer on the workspace shell. Closing the panel does not unmount it.

No iframe. No timer. Heap budget for placement is under 8 KiB per 100,000 calls. The cap for one pet is 8 MB.
