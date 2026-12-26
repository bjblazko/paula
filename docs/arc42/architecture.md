# Architecture of Paula

Structured after [arc42](https://arc42.org). Last updated: 2026-12-25.

## 1. Introduction and goals

A tinkering game for girls aged about 8 to 16. Children build something, try it, watch it fail in a funny way and improve it.

| Priority | Quality goal | Meaning |
|---|---|---|
| 1 | Joyful look and motion | The painted pixel style stays intact while everything moves smoothly, about 60 frames per second on the main device |
| 2 | Works anywhere, offline | Starts from a single local file; no account, no server, no internet |
| 3 | Freedom to change | Characters, places, weather and rules can be exchanged separately |
| 4 | Low threshold | A child can play without reading long texts or fearing to lose |

Stakeholders: the player, the author (designs, directs, tests in the studio), and later contributors once the project is open source.

## 2. Constraints

- Browser only, WebGPU preferred. If a backend ever becomes unavoidable, it is written in Go.
- Main device: MacBook Neo. Also: iPad 10 and 13, Fire tablets 8 and 10, iPhone 12, Motorola Edge 60 Neo.
- Saves stay on the device. No synchronisation and no sharing for now.
- No monsters, weapons, killing, survival stress or countdowns; no lecturing.
- Game texts in German and English, documentation in English.
- A license check is required before anything is published.

## 3. Context and scope

```mermaid
flowchart LR
  player([Player]) -->|mouse, touch, keys| game[Wald Magasti<br>in the browser]
  author([Author]) -->|F2| studio[Studio] --- game
  author -->|painted sheets| tools[Image tools] -->|generated parts| game
  game <-->|save game, settings| storage[(Browser storage)]
  game <-->|export, import| file[/Save file/]
```

The running game makes no network requests of its own. The web app version loads its files once from web space and keeps them.

## 4. Solution strategy

| Goal | Approach | Decision |
|---|---|---|
| Look | Low-resolution rendering, stepped light, one-pixel outlines; painted characters cut into parts | [ADR 1](adr/0001-three-js-as-drawing-layer.md), [ADR 6](adr/0006-painted-characters.md) |
| Freedom to change | Game rules know nothing about graphics | [ADR 2](adr/0002-core-without-graphics.md) |
| Offline | One self-contained HTML file, also used as web app | [ADR 4](adr/0004-single-file-and-web-app.md) |
| Weaker devices | WebGL 2 as automatic replacement, adjustable quality | [ADR 5](adr/0005-webgpu-with-webgl-fallback.md) |

## 5. Building block view

```mermaid
flowchart TD
  start[start.js] --> geschichte & spiel & studio & landschaft & technik
  studio --> figur & landschaft & kern
  spiel & orte & geschichte --> bewegung
  geschichte --> orte & spiel & technik
  spiel --> orte & figur & landschaft & technik & kern
  orte --> landschaft & technik & figur & kern
  figur --> technik
  spiel & geschichte & landschaft --> klang
  landschaft --> lib[three.js]
  orte --> physik
  physik --> rapier[Rapier]
  physik --> kern
  technik --> landschaft
  technik --> lib
```

| Block | Responsibility |
|---|---|
| `start.js` | Creates renderer and game, decides from the address what is shown, runs the frame loop |
| `kern` | Truss physics, plan of the marble run, terrain shape, save game format. Plain calculations, testable without a browser |
| `physik` | Free rigid bodies with Rapier: balls, slats, ground, bell. No graphics, tested in Node |
| `bewegung` | Walking, rolling, falling, finding the way to a tapped spot, and how Pip follows Paula |
| `spiel` | Bridge game: phases, cast, blueprint, Paula's mood and gaze, menu, translated texts |
| `geschichte` | The opening: script as a list of steps, player for camera, tasks, captions and voice |
| `orte` | Places: evening forest, workshop, valley with bridge, marble run |
| `figur` | Characters: skeleton, poses, cut parts, painting; the 3D robot |
| `klang` | Music, sounds and mixing desk; the composer is free of audio and graphics |
| `landschaft` | Time of day and weather to light, sky, fog, rain, snow |
| `studio` | Developer mode: panels, free camera, character stage, statistics |
| `technik` | Renderer with effects, shared look, fixed cameras, file access |

Rule: `kern` imports nothing outside `kern`. Known blemish: `technik/look.js` and `landschaft/klima.js` belong together closely, because every outdoor material reacts to weather.

### Characters

```mermaid
flowchart LR
  pose[Pose] --> skeleton[Skeleton in space] --> view[Nearest painted view<br>for each part] --> bend[Bend and place parts] --> sort[Sort by depth] --> light[Light each pixel] --> picture[Picture]
```

The studio shows the picture directly. In the game it becomes a texture on an upright board that faces the camera; a second, invisible board faces the sun and casts the shadow.

## 6. Runtime view

### The opening

`src/geschichte/script.js` lists every step: place, camera from and to, Paula, spoken lines with pauses, timed sounds, state of the place. A step is either film (runs for a time) or a task (waits for the player). `story.js` plays the list and then hands over to the bridge game.

```mermaid
flowchart LR
  title[Title] --> forest[Forest at dusk,<br>Paula's tree goes dark<br>film] --> light([Tap the light]) --> fall[Fall into the workshop] --> lamp([Tap the lamp]) --> wheel([Give Pip his wheel]) --> gear([Insert the gear]) --> lever([Pull the lever]) --> travel[Time stream<br>film] --> valley[Stone Age valley<br>film] --> bridge[Bridge game]
```

`zeilen.js` plans when each line is spoken: a step lists lines and pauses in seconds, recordings differ in length per language. `zeitrechnung.js` computes what the clock of the time machine shows on the way from today to 10000 BC. The story leaves questions open on purpose, to be answered later: who built the workshop, where that person is, why the trees glow, and whether anyone travelled before Paula.

With reduced motion the tree dims once instead of flickering, and the picture does not shake. The light never changes more than about twice a second.

If nothing happens for three seconds, a task marks what to touch. Space or Enter performs the step, so a mouse is not required. The film can be skipped up to the next task. `chapterAt` in `script.js` tells which chapter a step belongs to; the valley belongs to the last one.

### One attempt

```mermaid
stateDiagram-v2
  [*] --> bauen
  bauen --> fahrt: Paula or Pip steps on the bridge
  fahrt --> geschafft: reaches the other bank
  fahrt --> platsch: bridge breaks, falls into the water
  platsch --> bauen: rebuild
  geschafft --> bauen: rebuild
```

### One frame outdoors

```mermaid
sequenceDiagram
  participant L as start.js
  participant G as Bridge game
  participant K as Truss physics
  participant W as Weather
  participant P as Pipeline
  L->>G: draw(time step)
  G->>G: move Paula, Pip follows
  G->>K: advance in small steps
  K-->>G: forces, broken beams
  G->>W: update sun, sky, wind, wetness
  G->>G: paint Paula in the current light
  G->>P: render scene
  P->>P: shadows, colours, dark corners, glow, outlines
```

## 7. Deployment view

```mermaid
flowchart LR
  source[Source folder] -->|npm run bauen| build[werkzeuge/bauen.mjs]
  build --> single[dist/paula.html]
  build --> web[dist/web]
  single -->|double-click| browser1[Browser, offline]
  web -->|GitHub Actions| pages[GitHub Pages]
  pages -->|HTTPS| browser2[Browser] -->|service worker| offline[Installed app, offline]
```

- The single file is about 14 MB and contains code, images and license texts.
- Browsers block separate modules and images for pages opened from disk, which is why everything is embedded.
- The service worker keeps one version. A changed build gets a new version name; it is loaded in the background and used once the old version is closed.

## 8. Cross-cutting concepts

- **Pixel grid.** The picture is drawn with 540 rows (more while building on narrow screens) and enlarged without smoothing. Textures use 32 pixels per unit.
- **Object numbers.** Every object writes a number into a second image. Outlines appear where the number changes; the ground and painted characters have none.
- **Fog.** The amount depends on how much air lies between the camera and a point, averaged over height because fog is denser near the ground. So visibility only drops with distance. The amount is stored next to the object number, and outlines and dark corners fade with it. The building view uses a fixed distance, because its camera is placed artificially far away.
- **Weather.** All outdoor materials read the same values (`klima`): wind, wetness, snow, cloud shadow, night. Changes blend smoothly.
- **Quality.** Each effect can be switched off. There are three levels: `voll`, `sparsam` (without the expensive effects, Paula painted every second frame, 70 % of the forest) and `schnell` (also without shadows, 40 % of the forest). "Automatic" starts with `voll`, or `sparsam` when WebGPU is missing, and steps down when the device cannot keep up ([ADR 11](adr/0011-touch-first-interface.md)).
- **Two kinds of physics.** Building snaps to a grid. The bridge keeps its own truss calculation because it explains why a beam breaks. Balls, slats and the bell are rigid bodies in Rapier, stepped 120 times a second, at most twelve balls. The two do not influence each other yet. Rapier starts when the marble run is opened for the first time.
- **Paula and Pip.** Both are separate bodies with their own movement and weight. The player walks with Paula; Pip follows her trail, so he uses the same bridge, and stops at an edge. The bridge can break under either of them.
- **Developer mode.** Off by default: no studio and no link to it. The switch is in the menu under settings; F2 and the address `#studio` work too. The browser remembers the choice. The panels fold, and on an upright phone the studio sits below the picture.
- **Point and click.** See [ADR 11](adr/0011-touch-first-interface.md). `?pruefung` in the address gives `werkzeuge/geraete.mjs` access to the running game.
- **Layers.** The ground is drawn first (`ON_GROUND`), then marks on it without a depth test, then everything that stands on it. So a mark is never half buried and never covers a character; behind an obstacle it shines through faintly. A thing in the hand is moved halfway towards the camera and shrunk by the same factor: it looks unchanged but lies in front of everything.
- **Light.** Little ambient light, strong directed light. In the valley time passes by itself (about ten minutes for a day, slower at dawn and dusk) unless the player picks a time; the story arrives at dawn. In the workshop the swinging lamp moves the shadows, before that only the stove flickers (its own shadow only at level `voll`), and the time machine draws power from the lamp. Paula is a painted board, so she gets her own light (`src/figur/lichtkanten.js`): a floor of ambient light, shading from the strongest light, and coloured edges from up to three lights around her (sun or moon, lanterns, cave, stove, portal), computed on the graphics card from the outline of her picture. A final colour grade cools shadows, warms highlights and darkens the edges.
- **Music and sounds.** Computed live, bar by bar, from the situation in the game ([ADR 13](adr/0013-music-from-notes.md)).
- **Glowing trees.** `src/orte/trees.js` holds six designs. Number 6, the blossom tree, is Paula's tree and stands above the cave; the forest mixes the others (1, 2, 3, 4, 7), so pink appears only there. Numbers 5 and 8 were dropped; the remaining numbers stay as they were. `tree-kit.js` builds a design once, merges parts with the same material and plants it any number of times, each with its own size, turn and shade. Each planting has a life value from 0 to 1: as it falls, the light retreats from the crown into the root and the leaves turn grey. The studio shows all designs under "Versuche" → "Bäume" (`?versuch=baeume`, optional `&baum=6&zeit=tag&licht=aus`).
- **Experiments.** The marble run is a test bench for free physics. It is opened in the studio and is not part of the game.
- **Narration.** German and English lines are spoken by a synthetic voice and stored as MP3 files; the game loads only the current language. The text on screen and the spoken text must be identical, `npm test` checks this. Each line is spoken several times; `sprechen.py` keeps the take with the most melody that still matches the narrator's voice, pitch range and pace. A line may name a mood in `texte.json` (`fluestern`, `staunen`, `erschrocken`, `traurig`, `froh`); the mood's reference recording in `quellen/stimme/stimmungen/` gives the tone, the calm narrator's speaker embedding keeps the voice. New lines: edit `quellen/stimme/texte.json` and `texts.js`, run `sprechen.py` on a machine with a graphics card, then `node werkzeuge/stimme.mjs`.
- **Saving.** Bridge and marble run are saved after every change. Starting the story clears both; "straight to the valley" continues with what is saved. The format has a version number; damaged or foreign files are rejected without changing anything. Saves and settings under the former name `wald-magasti` are still read; `src/umzug.js` moves them to `paula` at start.
- **Languages.** Player texts are in `src/spiel/texts.js`. A test ensures that both languages are complete.
- **Accessibility.** Reduced motion switches off lightning, camera moves in the story, the flicker and swinging lamp in the workshop, and passing time. Controls have labels and a visible focus.

## 9. Architecture decisions

See the [decision records](adr/README.md).

## 10. Quality requirements

Measured on 2026-12-24 on a MacBook Neo (A18 Pro) in Chrome without a visible window, 1440 × 980, one run each.

| Scenario | Target | Measured |
|---|---|---|
| Building outdoors, full quality | 60 fps | 60 fps, 6.0 ms CPU time per frame |
| Free look in the landscape | 60 fps | 60 fps, 11.4 ms |
| Building outdoors, "Sparsam" | below full quality | 60 fps, 4.6 ms |
| Character stage, full window | 60 fps | 49 to 60 fps, 11.8 to 20.3 ms |
| Landscape on a CPU slowed down six times | playable, 30 fps | 25 to 27 fps, before "Sparsam" existed |
| Start from local file | works | works, with WebGPU and with WebGL 2 |
| Reload the web app without server | works | works |

No real tablet or phone has been measured yet. Simulated devices, see `npm run geraete` (Chrome, touch only, WebGL 2 except for the Edge 60, processor slowed two to four times, 2026-12-25): the whole game can be played by touch on iPhone 12, Edge 60 Neo, Fire 8 and iPad sizes. The distance between two building dots is at least 34 CSS pixels.

## 11. Risks and technical debt

Maintained in the [improvement documentation](../aim42/improvement.md).

## 12. Glossary

Code and folders use German terms, as the project language is German.

| Term | Meaning |
|---|---|
| Ansicht | One of the eight painted sides of a character |
| Bogen | Painted sheet with all views of a character |
| Fahrt, Platsch, Geschafft | Phases: crossing, fallen into the water, made it |
| Figur | Character |
| Klima | Shared weather values for all outdoor materials |
| Ort | Place, such as the valley or the workshop |
| Outfit, Schicht | Clothing set; extra layer such as a helmet |
| Quellen | Painted originals |
| Schnitt | Lines along which a character is cut into parts |
| Schnell, Sparsam, Voll | Quality levels, from fast to pretty |
| Werkzeuge | Tools |
