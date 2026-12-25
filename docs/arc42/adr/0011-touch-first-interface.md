# ADR 11: Colourful pixel interface, one menu, point and click

- Status: Accepted
- Date: 2026-12-25

## Context

The game shall be playable on phones and tablets. The author asked for point and click walking, a way back to earlier chapters with an offer to reset everything, a place for game settings outside the developer mode, and a colourful pixel look in the spirit of the Amiga, with a rainbow menu.

## Decision

- **Point and click.** A tap on the ground sends Paula there; holding the finger down leads her on. `src/bewegung/walk-to.js` plans the way: around the banks, and to the other side only over the bridge. Arrow keys and WASD still work and take precedence. In the building view, dots, beams and the space below the deck belong to the blueprint; every other tap is a walk. Paula never sets off by herself: there is no "Go" button, and the bridge has to carry from the moment someone steps on it. She walks; a double tap makes her run.
- **Chapters.** Arrows and a list in the menu jump to any chapter. Every jump asks whether the bridge stays or everything is reset.
- **One menu** (`index.html`, `src/spiel/menu.js`) holds chapters, settings, saved game, and legal information. Whatever a player may want to change is there and no longer in the studio: language, voice, picture quality, camera, forces, time of day, weather, saved game. The studio keeps what only the author needs.
- **Full screen.** The picture fills the window, without a frame. Only a small menu button and what can be done right now lie on top; hints fade after eleven seconds. The shape follows the window: while building from 0.45 to 2.4 (width to height), with more rows on narrow screens so that both banks stay visible; films from 0.72 to 2.4 with a wider lens on narrow screens. Beyond that the rest stays black. The first version (same day) had a colourful frame with permanent buttons; the author found it too loud.
- **Automatic quality.** Below 26 frames per second for three seconds, the game steps down one level: `voll`, `sparsam`, `schnell`. The limit is below 30 because browsers cap the rate at 30 when saving power.
- **Own font file.** `werkzeuge/schrift.mjs` turns our drawn letters into `assets/schrift/paula.ttf`. No foreign font, no font license.

## Deviations from huepattl-rams-design

The author decided against that design system for the game. Player interface: pixel font, rainbow title, coloured menu entries on a dark, translucent ground. The studio keeps its plain look.

## Consequences

- Font sizes must be multiples of 10 pixels, otherwise the letters blur.
- New player texts must use letters the pixel font knows; a test checks this.
- `npm run geraete` plays the whole game by touch on simulated devices. It does not replace real devices: Safari and slow graphics chips are not covered.
