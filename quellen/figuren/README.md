# Character source material

Each character has a folder here with its painted originals, and one in `assets/figuren/` with the generated parts. The parts are cut from the originals by `werkzeuge/figur.mjs`; never edit them by hand.

## Paula

| File in `paula/` | Content | Needed for |
|---|---|---|
| `figurenbogen.jpeg` | Full figure from eight sides | Body, outfit, neutral head |
| `gesichter-klein.jpeg` | Emotions from five sides | Faces |
| `gesichter-gross.jpeg` | Emotions, larger, from three sides | Faces, light bulb |
| `referenz/` | Early sketches | Reference only, not used by the game |

Helmet and goggles are drawn by `werkzeuge/schichten.mjs` and have no original.

## To change Paula

Hand `figurenbogen.jpeg` to the artist or image generator as the template, plus both face sheets if the face changes. For a new outfit the figure sheet alone is enough, because the head stays the same.

Requirements for a figure sheet:

- 2720 × 1530 pixels, like the original; pixel-art look with the same pixel size
- Eight separate figures side by side, not touching each other
- Same pose as the template: upright, arms slightly away from the body, feet on one line
- Same proportions. Elbows, wrists, belt and hem must stay at the same height, because the cut lines are fixed.
- Plain cream paper background (`#F7F0DE`), no text, no frame
- Order from left to right:

| Position | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Turned by | 0° (front) | 45° | 90° (facing right) | 225° | 180° (back) | 135° | 270° (facing left) | 315° |

Then:

```sh
node werkzeuge/figur.mjs paula kopf
node werkzeuge/figur.mjs paula outfit winter quellen/figuren/paula/winter.jpeg "Winter"
```

The outfit appears in the studio by itself. The positions of the faces on the face sheets are set in `werkzeuge/gesichter.mjs`; new sheets must keep the layout, or the positions must be adjusted there.

## To add a character

1. Paint a figure sheet and both face sheets on Paula's templates.
2. Put them in `quellen/figuren/<id>/` under the same file names.
3. Run the `kopf`, `outfit` and `schichten` commands with the new id.
4. Add the id and name to `assets/figuren/index.json`. The studio then offers the character.

This works for characters with Paula's proportions. Others need their own cut lines, which are shared by all characters today (`src/figur/schnitt.js`).

The robot is not painted. It is built from simple 3D shapes in `src/figur/robot.js`.
