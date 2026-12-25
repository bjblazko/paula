# ADR 9: Rapier for free physics

- Status: Accepted
- Date: 2026-12-24

## Context

Balls on slats, crates and seesaws need collisions between arbitrary bodies. The truss calculation knows only beams and joints. The game must run offline from a single file, so the library has to work without loading further files.

## Decision

`@dimforge/rapier3d-compat` 0.21.0, version pinned. Its WebAssembly part is embedded in the script. It is used only in `src/physik`.

Checked on 2026-12-24: Apache 2.0, no further npm packages, no known vulnerabilities in OSV and `npm audit`, last release in September 2026.

Writing our own collision physics was rejected: a lot of work for a worse result.

## Consequences

- The offline file grows by about 5.8 MB, because the embedded WebAssembly is encoded twice. Storing the scripts as percent-encoded text would be smaller, but the file then did not start in Chrome.
- Apache 2.0 requires passing on the license text; the build does so. It is compatible with MIT, Apache 2.0 and GPL 3, but not with GPL 2 only. This matters for the open choice of our own license.
- The WebAssembly part contains further Rust libraries. Their notices must be checked before publication.
- Speed on the Fire tablets has not been measured.
