# Improvement of Wald Magasti

Structured after [aim42](https://aim42.org): analyze, evaluate, improve. Last updated: 2026-12-24.

```mermaid
flowchart LR
  analyze[Analyze<br>collect issues] --> evaluate[Evaluate<br>effect and priority] --> improve[Improve<br>small steps] --> analyze
```

## Analyze: known issues

| ID | Issue | Evidence | Effect | Priority |
|---|---|---|---|---|
| I1 | No real tablet or phone tested | Only a MacBook Neo has been measured | Unknown whether the game is playable on Fire tablets | High |
| I2 | No touch controls for free walking | Walking after reaching the bank needs arrow keys or WASD | Tablet players can build and start, but not steer | High |
| I3 | Building is limited to one fixed site | Bridge; the marble run is only a test in the studio, [ADR 7](../arc42/adr/0007-free-building.md) | Core idea not yet reached | High |
| I4 | Painting characters costs processor time | 4.6 to 6.0 ms per frame outdoors, up to 20.3 ms on the character stage | Limits weak devices and several characters at once | Medium |
| I5 | Collapse stutters occasionally | 283 ms once in two separate runs | Short hitch at the most exciting moment | Medium |
| I6 | Many draw calls | About 350 to 460 per frame | Costs time on weak devices | Medium |
| I7 | Cut lines shared by all characters | `src/figur/schnitt.js` | New characters must have Paula's proportions | Medium |
| I8 | Save export only in the studio | `src/studio/save-panel.js` | Players cannot back up their game themselves | Low |
| I9 | Faint stripes on meadows at night | Seen while driving; probably the "Dunkle Ecken" effect | Cosmetic | Low |
| I10 | Terrain formula exists twice | `src/kern/terrain.js`, `src/orte/valley.js` | Changes can get out of step | Low |
| I11 | Interface checks are not part of `npm test` | Done with temporary scripts so far | Regressions are noticed late | Medium |
| I12 | Free bodies and bridge do not influence each other | `src/physik`, `src/kern/truss.js` | A heavy ball cannot load or break the bridge | Medium |
| I13 | Offline file is 13.5 MB | Embedded physics library | Longer first start on weak devices, not measured there | Low |
| I14 | Notices of the Rust libraries inside Rapier not collected | [ADR 9](../arc42/adr/0009-rapier-for-free-physics.md) | Must be settled before publication | Medium |
| I15 | The story ends at the bridge | `src/geschichte/script.js` | The bridge has no goal and no ending, the old tree stays dark | High |
| I16 | Terms for the synthetic voice not checked | [ADR 10](../arc42/adr/0010-opening-as-script.md) | Must be settled before publication | Medium |

## Evaluate: risks

| Risk | Precaution |
|---|---|
| License of the project undecided (MIT, Apache 2.0 or GPL) | Decide before the first publication; run the full legal check |
| Terms of use and origin of the painted originals not documented | Clarify and record before publication |
| Rights to the character are separate from the code license | State it in the license notes |
| Browser deletes saves | Export file exists; ask players to install the web app |
| three.js changes incompatibly | Version pinned; update separately and compare pictures |

## Improve: next steps

| Step | Solves | Done when |
|---|---|---|
| 1. Measure on iPad and Fire tablet with the studio statistics | I1 | Frame rate and quality level recorded in the architecture, section 10 |
| 2. Next free bodies: crates, seesaw, ball on the bridge | I3, I12 | A ball can break a weak bridge |
| 3. Touch steering | I2 | A child can walk around on a tablet |
| 4. Keep browser checks in the project | I11 | `npm test` or a second command covers saving, studio and offline start |
| 5. Combine trees and bridge parts into fewer draw calls | I6 | Draw calls halved without visible change |
| 6. Prepare debris before the first collapse | I5 | No frame above 50 ms in ten collapses |

## Done

| Date | Improvement |
|---|---|
| 2026-12-24 | Throwaway prototype replaced by one structured app with studio |
| 2026-12-24 | Rules separated from graphics, tests for physics, saves and languages |
| 2026-12-24 | Offline single file and web app |
| 2026-12-24 | Unused images and code removed; painted originals sorted by character and place |
