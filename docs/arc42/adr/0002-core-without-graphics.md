# ADR 2: Game core without graphics

- Status: Accepted, provisional
- Date: 2026-12-24

## Context

Rules and physics should outlive the graphics library and be testable without a browser.

## Options

- **Separate core folder:** simple rule, easy to check
- Rules inside scene objects: less code at first, but tied to three.js

## Decision

`src/kern` imports nothing outside itself. Graphics read from it, never the other way round.

## Consequences

Physics, terrain and save games are tested in Node. Driving still uses the vector class of three.js and remains in `spiel` for now. The terrain formula exists twice, once for the CPU and once as a shader; both must be changed together.
