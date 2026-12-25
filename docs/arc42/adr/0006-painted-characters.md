# ADR 6: Painted characters, cut into parts

- Status: Accepted
- Date: 2026-12-24

## Context

The painted look of Paula must be preserved, while she turns freely and moves smoothly.

## Options

- Finished sprite sheets: every movement from every side must be painted
- 3D model: free movement, but loses the painted look
- **Painted views cut into parts, moved by a 3D skeleton**

## Decision

Eight painted views are cut into parts. A skeleton moves them; each part uses the nearest painted view and bends along the joints. The picture is calculated on the processor.

## Consequences

New movements need no new pictures, and new outfits need one sheet. The calculation costs processor time, which matters on weak devices. Cut lines are shared, so characters need similar proportions for now.
