# ADR 1: Three.js as drawing layer

- Status: Accepted, provisional
- Date: 2026-12-24

## Context

The game needs WebGPU, shadows, light, post-processing and a replacement for devices without WebGPU. The author wants as much freedom as possible.

## Options

| Option | For | Against |
|---|---|---|
| **three.js** | Current look already runs on it; WebGPU, own shaders and WebGL 2 replacement included; MIT | Interfaces change often between versions |
| Plain WebGPU | Full control, no dependency | Shadows, light, effects and the replacement must be written first |
| Plain WebGL | Runs everywhere | Dated technology, no way to WebGPU features |
| Babylon.js | Complete engine | Largest of the options, prescribes more structure |
| PlayCanvas | Complete engine | Prescribes more structure; sources disagree on how mature its WebGPU support is |

## Decision

Use three.js for drawing only. Rules, physics, characters, weather logic and saving are our own code. The version is pinned.

## Consequences

We keep freedom where it matters and avoid writing basics. Updates of three.js need a visual check.
