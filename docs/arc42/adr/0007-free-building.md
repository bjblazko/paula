# ADR 7: Free building in the world

- Status: Accepted
- Date: 2026-12-24

## Context

Children should be able to build rather freely, not only on one fixed building site. This influences the engine more than any other decision.

## Options

| Option | For | Against |
|---|---|---|
| **A. Parts that snap together, anywhere in the world** | Clear to build on touch screens; extends the existing beam physics; forces can be shown | Needs a 3D version of the physics and limits on size |
| B. Free rigid bodies with a physics library | Anything can be stacked and thrown | Hard to control for children, unsteady towers, another dependency, weak devices suffer |
| C. Several fixed building sites | Smallest step, easy to balance | Not really free |

## Decision

Building and physics are treated separately. Parts snap together by default (option A, reached through C). What happens afterwards may be free physics: rolling, falling, swinging (part of option B), see [ADR 9](0009-rapier-for-free-physics.md).

## Consequences

- The truss calculation stays for bridges and shows the forces.
- The marble run is the second building site and the first with free bodies.
- Still open: a heavy ball loading the bridge, sites chosen by the player, 3D structures.
