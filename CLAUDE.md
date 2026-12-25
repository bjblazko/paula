# Paula

- Overview: `README.md`. Architecture: `docs/arc42/architecture.md`. Known issues: `docs/aim42/improvement.md`.
- Documentation is in English; keep arc42, aim42 and the README current with every relevant change. Larger decisions get an ADR in `docs/arc42/adr/`.
- Technical names (package, storage keys, files) use `paula`. "Wald Magasti" is the title and world shown to players.
- Player texts go into `src/spiel/texts.js`, always German and English. The studio is German.
- `src/kern` must not import anything from outside `src/kern`.
- Never edit `assets/` by hand; regenerate it from `quellen/` with `werkzeuge/`. If asked for material to change Paula, follow `quellen/figuren/README.md`.
- Check with `npm test` and `npm run bauen`; the build in `dist/` must start from disk.
