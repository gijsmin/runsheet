# 0009. Production `web` is an SSR-capable Cloud Run service

## Status

Superseded — 2026-05-29 by [ADR 0010](0010-separate-marketing-and-dashboard.md)

> The public site is split into a Cloudflare Pages **marketing** app (`apps/web`, statically prerendered) and a
> Cloudflare Pages **dashboard** (`apps/dashboard`, static SPA). Server-side slug resolution / real 404s are handled in
> the dashboard app against `api`, not an SSR Cloud Run service. The decision below is retained for history.

## Context

The target needs a public `web` service that resolves workspace slugs **server-side** and returns **real server 404s**
for invalid slugs, without touching Postgres. Today `apps/dashboard` is a **client-only** SPA (Vite + TanStack React
Router) that resolves slugs via a GraphQL query in client loaders and renders a client-side not-found.

## Decision

The production target is an **SSR-capable `web` Cloud Run service** that calls `api` server-side (via
`GET /internal/workspaces/:slug/resolve`, authenticated with `X-Internal-Token`) before rendering, and returns a real
`404` for unknown slugs. **The migration path is open**: either evolve `apps/dashboard` into `apps/web`, or stand up a
new `apps/web` and move routes gradually. See [internal-api-and-ssr.md](../docs/internal-api-and-ssr.md).

## Consequences

- Requires adding SSR (e.g. TanStack Start) and a new internal resolve endpoint on `api` (doesn't exist yet).
- `web` still never connects to Postgres — it calls `api`.
- The exact rename-vs-new-app strategy is an open question ([open-questions.md](../docs/open-questions.md)).

## Alternatives considered

- **Keep client-only SPA** — cannot return real server 404s or do server-side slug resolution.
- **Let `web` query the DB directly** — rejected: violates the `web`-never-touches-Postgres invariant.
