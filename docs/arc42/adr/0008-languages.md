# ADR 8: Languages

- Status: Accepted
- Date: 2026-12-24

## Context

The game is for children in Germany first and will be open source later.

## Options

- **Game German and English, documentation English, studio German**
- Everything in both languages: more upkeep without benefit for players

## Decision

Player texts exist in German and English; the browser language decides at first, players can switch. The studio stays German.

## Consequences

A test fails if a text is missing in one language. Code identifiers mix German domain terms and English technical terms; the glossary explains them.
