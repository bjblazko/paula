# ADR 3: No backend, saves on the device

- Status: Accepted
- Date: 2026-12-24

## Context

Playing on one device is enough. Synchronisation and sharing are not wanted for now. The players are children, so collecting no data is a benefit.

## Options

- **Browser storage plus save file:** no server, no accounts
- Go backend: only needed for synchronisation, online sharing or playing together

## Decision

Save automatically in browser storage, and offer export and import as a file. If a backend becomes unavoidable, it will be written in Go.

## Consequences

Clearing browser data deletes the save. Safari may delete data of websites that have not been used for a while; an installed web app is less affected. Export is currently in the studio only.
