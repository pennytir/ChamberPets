# ChamberPets

Small pet contract for OpenChamber. A pet is a face image the host paints over the chat. It is not a Work Status section and not an iframe.

```json
"pet": { "face": "assets/penny.svg", "title": "Penny", "size": 72 }
```

`size` is 48 to 72 CSS pixels. The host drags the face, opens the panel on click, and sets mood from the session it already has. No timer, no second document.

The pet layer is not the extension panel. The host mounts it on the workspace shell. Closing the panel does not unmount the pet.
