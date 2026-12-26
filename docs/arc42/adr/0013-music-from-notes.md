# ADR 13: Music and sounds are computed while playing

- Status: Accepted
- Date: 2026-12-26

## Context

The author asked for calm music that follows what happens, in the spirit of iMUSE, and for sounds of wind, rain, thunder, forest and machines. Everything shall be generated live, without sound files. Chosen: a warm music box sound, reaction to places and events, music with pauses.

## Decision

- **Notes.** `src/klang/themen.js` holds a written-out title song and four own themes that share one motif. `komponist.js` writes them bar by bar from the situation (night, rain, load on the bridge, building); it is pure and tested without audio.
- **Conductor.** `kapelle.js` finishes the running bar, plays one bar on the fifth step of the new key and then starts the new theme. After about two minutes the music ends properly and rests for 45 to 75 seconds; during the story it does not rest. Short phrases comment on events in the current key. For great moments (light under the root, the workshop, Pip awake, the gear in place, arrival in the valley, bridge crossed) the running piece falls silent, a fanfare takes over, and the narrator waits for it.
- **Sound.** `instrumente.js` (music box, plucked string, flute, pad, bass, ticks), `effekte.js` (single sounds) and `geraeusche.js` (loops and animals) use only the Web Audio API of the browser. No library, no file.
- **Situation.** `lage.js` reads place, weather and events each frame, so game code only calls `ton(name)` and `phrase(name)`.
- **Mix.** `klang.js` lowers music and sounds while the narrator speaks. Music and sounds can each be set to on, quiet or off.

## Consequences

- Nothing is heard before the first tap or key press; browsers require that. So the title first asks for the language, every time; that tap starts the title song.
- `npm run klangprobe` renders samples offline and measures loudness. It cannot judge beauty; that takes ears.
- The narrator stays a recording ([ADR 10](0010-opening-as-script.md)).
