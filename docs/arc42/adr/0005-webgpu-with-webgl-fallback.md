# ADR 5: WebGPU with WebGL 2 as replacement

- Status: Accepted, provisional
- Date: 2026-12-24

## Context

WebGPU is wanted, but older tablets do not have it everywhere.

## Options

- WebGPU only: excludes some of the listed devices
- **WebGPU with automatic WebGL 2 replacement and quality levels**
- WebGL 2 only: gives up WebGPU

## Decision

three.js switches to WebGL 2 by itself. Without WebGPU the game starts in the "Sparsam" quality level.

## Consequences

Shaders must be written in the three.js shading language so that they work in both. Effects that only WebGPU can do need a simpler variant. Tested in Chrome with WebGPU switched off; real tablets are still to be tested.
