# ADR 12: Published on GitHub Pages, code under Apache 2.0

- Status: Accepted
- Date: 2026-12-25

## Context

The game shall be playable directly from a public repository without running a server.

## Decision

- `.github/workflows/seite.yml` tests every push to `main`, builds the web app and publishes it on GitHub Pages. Actions are pinned to exact commits.
- The code is licensed under Apache 2.0. Pictures, voice and the character Paula are excluded, see `LICENSE-ASSETS.md`.
- License texts of all libraries, including the Rust libraries inside Rapier, are collected in `assets/lizenzen.json` and shown in the game. A test compares the list with `package.json`.
- Imprint and privacy information are in the menu under "About the game". The imprint is a link to the author's website.

## Consequences

- GitHub receives the IP address of every visitor. The game itself sends nothing.
- After changing a library, run `node werkzeuge/lizenzen.mjs`. The list of Rust libraries (`quellen/lizenzen/rust.json`) must be checked by hand when Rapier is updated: names from the paths inside the wasm file, the rest from the dependency list of rapier.js.
