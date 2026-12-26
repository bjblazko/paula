# Improvement of Paula

Structured after [aim42](https://aim42.org): analyze, evaluate, improve. Last updated: 2026-12-25.

```mermaid
flowchart LR
  analyze[Analyze<br>collect issues] --> evaluate[Evaluate<br>effect and priority] --> improve[Improve<br>small steps] --> analyze
```

## Analyze: known issues

| ID | Issue | Evidence | Effect | Priority |
|---|---|---|---|---|
| I1 | No real tablet or phone tested | Simulated devices pass (`npm run geraete`); Safari on iPad and iPhone and the graphics chips of Fire tablets are untested | Unknown whether the game is playable on Fire tablets | High |
| I3 | Building is limited to one fixed site | Bridge; the marble run is only a test in the studio, [ADR 7](../arc42/adr/0007-free-building.md) | Core idea not yet reached | High |
| I4 | Painting characters costs processor time | 4.6 to 6.0 ms per frame outdoors, up to 20.3 ms on the character stage | Limits weak devices and several characters at once | Medium |
| I5 | Collapse stutters occasionally | 283 ms once in two separate runs | Short hitch at the most exciting moment | Medium |
| I6 | Many draw calls | About 350 to 460 per frame | Costs time on weak devices | Medium |
| I7 | Cut lines shared by all characters | `src/figur/schnitt.js` | New characters must have Paula's proportions | Medium |
| I9 | Faint stripes on meadows at night | Seen while driving; probably the "Dunkle Ecken" effect | Cosmetic | Low |
| I10 | Terrain formula exists twice | `src/kern/terrain.js`, `src/orte/valley.js` | Changes can get out of step | Low |
| I11 | Device checks run by hand only | `npm run geraete` needs Chrome and the local server, not part of the publishing workflow | Regressions can be noticed late | Low |
| I12 | Free bodies and bridge do not influence each other | `src/physik`, `src/kern/truss.js` | A heavy ball cannot load or break the bridge | Medium |
| I13 | Offline file is 13.5 MB | Embedded physics library | Longer first start on weak devices, not measured there | Low |
| I14 | List of Rust libraries inside Rapier partly derived | Ten names and versions are proven by the wasm file, the others come from the dependency list of an older release (`quellen/lizenzen/rust.json`) | List may name too many or, less likely, miss one | Low |
| I15 | The story ends at the bridge | `src/geschichte/script.js` | The bridge has no goal and no ending, Paula's tree stays dark | High |
| I17 | Long pause at the first start without WebGPU | Forest title on a MacBook Neo with WebGL 2, empty cache, one run on 2026-12-25: longest pause 6.3 s, before the new trees 4.0 s. With WebGPU about 1.0 s, before 0.9 s | Older tablets may wait noticeably longer | Medium |
| I19 | The story does not remember the chapter | `src/geschichte/story.js` | After closing the browser the game starts at the title; the bridge is kept | Low |
| I18 | The forest draws about 570,000 triangles per frame | Studio statistics, before the new trees about 146,000; 60 frames per second on a MacBook Neo | Unknown on tablets, see I1. Remedy: fewer or simpler distant trees | Medium |

## Evaluate: risks

| Risk | Precaution |
|---|---|
| Purely AI-made pictures may not be protected by copyright, so the exclusion in `LICENSE-ASSETS.md` may be hard to enforce | Accepted; origin is stated there |
| Imprint is on another website | Keep the link working; mention the game there |
| Rights to the character are separate from the code license | State it in the license notes |
| Browser deletes saves | Export file exists; ask players to install the web app |
| three.js changes incompatibly | Version pinned; update separately and compare pictures |

## Improve: next steps

| Step | Solves | Done when |
|---|---|---|
| 1. Measure on iPad and Fire tablet with the studio statistics | I1 | Frame rate and quality level recorded in the architecture, section 10 |
| 2. Next free bodies: crates, seesaw, ball on the bridge | I3, I12 | A ball can break a weak bridge |
| 3. Combine trees and bridge parts into fewer draw calls | I6 | Draw calls halved without visible change |
| 4. Prepare debris before the first collapse | I5 | No frame above 50 ms in ten collapses |

## Done

| Date | Improvement |
|---|---|
| 2026-12-24 | Throwaway prototype replaced by one structured app with studio |
| 2026-12-24 | Rules separated from graphics, tests for physics, saves and languages |
| 2026-12-24 | Offline single file and web app |
| 2026-12-24 | Unused images and code removed; painted originals sorted by character and place |
| 2026-12-25 | Walking by tapping, chapters back and forth, menu with settings and saved game, studio usable on phones (I2, I8) |
| 2026-12-25 | Device check `npm run geraete`, automatic picture quality |
| 2026-12-25 | Legal check, license, notices, publishing on GitHub Pages (I14 mostly, I16) |
| 2026-12-25 | Forest uses the chosen tree designs, Paula's tree visibly goes dark |
| 2026-12-25 | Full-screen picture with a small menu button, no "Go" button, marks and held things always in the right layer, moving light and passing time |
| 2026-12-26 | Paula brighter, with coloured edges from the lights around her |
| 2026-12-26 | Live music and sounds that follow the game |
| 2026-12-26 | Longer opening with open questions, first time travel with date clock and time stream, dramatic end of the tree's light, whirl into the tree, narration with moods in German and English, language choice before the title song; starting the story clears the building site |
