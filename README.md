# Paula

**[▶ Play in the browser](https://bjblazko.github.io/paula/)** · no account, no ads, nothing to install

![Title picture: a glowing forest at night with a large pink blossom tree and the title Wald Magasti in rainbow colours](docs/bilder/titel.png)

*Wald Magasti* (Magasti Forest) is a browser game about building, tinkering and trying again. Princess Paula would rather build things than sit in the castle. When the glowing trees go dark, she finds a workshop under a root, a round robot called Pip, and a machine that travels through time. There are no monsters, no countdowns and no way to lose. The music and all sounds are computed while you play and follow place, weather and events.

The game is in an early state: a playable opening with German narration, one valley with a bridge to build, in German and English. **Wald Magasti** is the title shown in the game; `paula` is the name of the project.

| Build a bridge and see which beams carry the load | On the phone |
|---|---|
| ![Paula and Pip are crossing a wooden bridge over a river](docs/bilder/bruecke.png) | ![The bridge valley on an upright phone](docs/bilder/handy.png) |

| The workshop | The menu |
|---|---|
| ![A cosy workshop with a time machine, tools and Pip the robot](docs/bilder/werkstatt.png) | ![Rainbow-coloured pixel menu](docs/bilder/menue.png) |

## How to play

| You want to | Do this |
|---|---|
| Follow the story | Tap what the golden ring marks, or drag it to its place |
| Build | Drag from dot to dot for a beam, tap a beam to remove it. Then tap the other bank. |
| Walk | Tap the ground. Tap twice to run, hold to keep leading Paula. Arrow keys or WASD work too, with Shift to run. |
| Go back a chapter | ☰ in the corner, then ◀ and ▶. You can keep your bridge or reset everything. |
| Change language, voice, music, sounds, picture, weather | ☰ Menu, Settings |

It is made for current browsers on computers, tablets and phones. So far it has been tested in Chrome, including simulated phones and tablets, but not yet in Safari or on real devices. Once opened, it also works offline; "Add to Home Screen" installs it. [One single file](https://bjblazko.github.io/paula/paula.html) (14 MB) can be saved and started by double-click.

## Development

Requires Node.js, Python 3 and, only for rebuilding images, `ffmpeg`.

```sh
npm ci          # installs the two dependencies, three.js and Rapier
npm start       # http://127.0.0.1:8123
npm test
npm run bauen   # writes the distributable versions to dist/
npm run geraete # plays the game by touch on simulated phones and tablets (needs Google Chrome and npm start)
npm run klangprobe # renders music and sounds to files and measures loudness (same needs)
```

| Result of `npm run bauen` | Use |
|---|---|
| `dist/paula.html` | One self-contained file. Double-click to play, no server needed. |
| `dist/web/` | The same game as an installable web app (PWA). Needs HTTPS web space once, then works offline. |

Every push to `main` is tested and published on GitHub Pages by `.github/workflows/seite.yml`.

## Studio

The studio is the built-in developer mode. It is off by default, so players see only the game. The switch is in the menu under Settings; **F2** and `#studio` in the address work too. It also works on phones.

| Area | Address | What it does |
|---|---|---|
| Game | `#studio` | Play with live statistics, any step of the story, experiments, all light and weather controls |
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
  spiel --> klang["klang<br>live music and sounds"]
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

## Privacy

The game sends nothing. Saved games and settings stay in the browser. The website is hosted on GitHub Pages, so GitHub receives the IP address of visitors. Details are in the game under Menu, About the game. [Imprint](https://huepattl.de/impressum)

## License

- **Code:** [Apache License 2.0](LICENSE)
- **Pictures, voice and the character Paula:** all rights reserved, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md). They were made with the help of AI.
- **Libraries:** three.js (MIT), Rapier (Apache 2.0) and the Rust libraries inside it. All texts are in the game under Menu, About the game, and in `LICENSES.txt` of the web app.
