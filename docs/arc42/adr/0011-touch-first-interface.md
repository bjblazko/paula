# ADR 11: Colourful pixel interface, one menu, point and click

- Status: Accepted
- Date: 2026-12-25

## Context

The game shall be playable on phones and tablets. The author asked for point and click walking, a way back to earlier chapters with an offer to reset everything, a place for game settings outside the developer mode, and a colourful pixel look in the spirit of the Amiga, with a rainbow menu.

## Decision

- **Point and click.** A tap on the ground sends Paula there; holding the finger down leads her on. `src/bewegung/walk-to.js` plans the way: around the banks, and to the other side only over the bridge. Arrow keys and WASD still work and take precedence. In the building view, taps belong to the blueprint.
- **Chapters.** Arrows above the picture and a list in the menu jump to any chapter. Every jump asks whether the bridge stays or everything is reset.
- **One menu** (`index.html`, `src/spiel/menu.js`) holds chapters, settings, saved game, and legal information. Whatever a player may want to change is there and no longer in the studio: language, voice, picture quality, camera, forces, time of day, weather, saved game. The studio keeps what only the author needs.
- **Shape of the picture.** Films are always 16:9. While building, the picture may be as narrow as 7:10, so that the bridge stays large on an upright phone. On flat screens the controls move beside the picture.
- **Automatic quality.** Below 26 frames per second for three seconds, the game steps down one level: `voll`, `sparsam`, `schnell`. The limit is below 30 because browsers cap the rate at 30 when saving power.
- **Own font file.** `werkzeuge/schrift.mjs` turns our drawn letters into `assets/schrift/paula.ttf`. No foreign font, no font license.

## Deviations from huepattl-rams-design

The author decided against that design system for the game. Player interface: bright colours, colour stripes, bevelled buttons, moving rainbow in the menu (still with reduced motion). The studio keeps its plain look.

## Consequences

- Font sizes must be multiples of 10 pixels, otherwise the letters blur.
- New player texts must use letters the pixel font knows; a test checks this.
- `npm run geraete` plays the whole game by touch on simulated devices. It does not replace real devices: Safari and slow graphics chips are not covered.
