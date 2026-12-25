# Paula

**Wald Magasti** is the title shown in the game; `paula` is the name of the project, the package and all technical identifiers.

A browser game about building, tinkering and trying again. Paula and her round robot travel through the forest kingdom of Magasti, build bridges and see what holds. There are no monsters, no countdowns and no way to lose.

The game runs entirely in the browser, without a server and without an internet connection. It is in an early state: a playable opening with narration, one valley with a bridge to build, and one workshop.

## Quick start

Requires Node.js, Python 3 and, only for rebuilding images, `ffmpeg`.

```sh
npm ci          # installs the two dependencies, three.js and Rapier
npm start       # http://127.0.0.1:8123
npm test
npm run bauen   # writes the distributable versions to dist/
```

| Result of `npm run bauen` | Use |
|---|---|
| `dist/paula.html` | One self-contained file. Double-click to play, no server needed. |
| `dist/web/` | The same game as an installable web app (PWA). Needs HTTPS web space once, then works offline. |

## Studio

The studio is the built-in developer mode. It is off by default, so players see only the game. **F2** switches it on and off; `#studio` in the address switches it on as well.

| Area | Address | What it does |
|---|---|---|
| Game | `#studio` | Play with live statistics, all light and weather switches, save files |
| Character | `#studio/figur` | Turn a character freely; movements, emotions, outfits, lamp |
| Landscape | `#studio/landschaft` | Look around freely; place, time of day, weather, effects |

Settings can also be passed in the address, for example `?stunde=17&wetter=regen&ecken=aus#studio/landschaft`.

## How it fits together

```mermaid
flowchart TD
  start["start.js<br>app shell"] --> spiel["spiel<br>bridge game, cast, texts"]
  start --> studio["studio<br>developer mode"]
  spiel --> orte["orte<br>valley, workshop, bridge"]
  spiel --> figur["figur<br>characters and robot"]
  studio --> figur
  orte --> landschaft["landschaft<br>light, sky, weather"]
  orte --> technik["technik<br>renderer, look, cameras"]
  spiel --> kern["kern<br>physics, terrain, save games"]
  orte --> kern
  orte --> physik["physik<br>free bodies: balls, bell"]
  physik --> rapier["Rapier<br>rigid body physics"]
  technik --> three["three.js<br>WebGPU or WebGL 2"]
```

| Folder | Content |
|---|---|
| `src/` | The game. Loaded by the browser as it is, there is no build step during development. |
| `assets/` | Images the game loads. Generated, except for the index files. |
| `quellen/` | Painted originals from which `assets/` is generated |
| `werkzeuge/` | Tools for images, build, local server, and the tests |
| `docs/` | Architecture and improvement documentation |

## Documentation

- [Architecture (arc42)](docs/arc42/architecture.md) with [decision records](docs/arc42/adr/README.md)
- [Improvement (aim42)](docs/aim42/improvement.md): known issues, risks, next steps
- [Changing Paula or adding a character](quellen/figuren/README.md)

## Languages

The game speaks German and English. The studio is a tool for the author and is German only. Documentation is in English.

## License

Not decided yet; an open source license is planned. three.js is used under the MIT license, Rapier (physics) under Apache 2.0. Both texts are included in every build.
