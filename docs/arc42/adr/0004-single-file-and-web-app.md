# ADR 4: One self-contained file, also used as web app

- Status: Accepted, provisional
- Date: 2026-12-24

## Context

The game must start offline, if necessary by double-clicking an HTML file. A test in Chrome showed that pages opened from disk cannot load separate modules, images or data files.

## Options

- **Own build script embedding everything:** no further dependency, about 65 lines
- Bundler such as esbuild: smaller result, additional tool
- Separate files plus local server: too complicated for players

## Decision

`werkzeuge/bauen.mjs` embeds modules, images and styles as data addresses in one HTML file. The web app consists of the same file plus manifest and service worker.

## Consequences

The file is about 7.7 MB, as nothing is minified. During development the browser loads the source files directly. A bundler can be added later without changing the game.
