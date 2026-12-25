# ADR 10: Opening as a script with synthetic narration

- Status: Accepted, provisional
- Date: 2026-12-24

## Context

The game needs a beginning that shows the world and gives the building tasks a reason. Its pace will be tuned many times. The author wants camera moves, texts in pixel lettering, a spoken German narration, and a workshop made without external pictures.

## Decision

- The opening is data: one list of steps in `src/geschichte/script.js`. It runs in the game's own renderer, not as a video.
- Forest and workshop are built from our own shapes and textures. The painted workshop picture is no longer part of the game.
- The pixel lettering is drawn by us in `src/technik/pixel-font.js`. No font file, no font license.
- The voice is "Lyra", a designed synthetic voice (Qwen3-TTS), generated on the author's own machine. No real person was imitated and nothing was sent to a service.

## Deviations from huepattl-rams-design

Captions use pixel lettering and gold for tasks, and marks pulse gently. Reason: they belong to the game picture, not to the interface around it. The author asked for the lettering. Buttons below the picture follow the design system.

## Consequences

- Changing the pace means changing numbers in one file; the studio jumps to every chapter.
- A changed German line has to be spoken again. A test compares texts and recordings by wording, not by listening.
- English has no voice yet.
- License terms of the speech model and the duty to label synthetic speech must be checked before publication.
