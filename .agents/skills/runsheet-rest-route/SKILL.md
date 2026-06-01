---
name: runsheet-rest-route
description: Conventions for adding an Runsheet REST/HTTP route (Fastify plugin). Use when editing apps/api HTTP routes. REST is reserved for a small set of operational/auth/webhook endpoints.
paths: apps/api/src/modules/**/routes/**, apps/api/src/core/http/**
---

Adding a REST endpoint — full rules in `docs/dev/operating-manual.md` §6:

- REST is reserved for health/readiness, auth (csrf/refresh/logout, OAuth start/callback), email unsubscribe, and Stripe webhooks. Everything else is GraphQL — confirm the endpoint truly belongs in REST before adding it.
- One Fastify plugin per endpoint at `src/modules/<domain>/routes/<endpoint>.ts`, registered through the module's thin `routes.ts` and the single aggregator `src/core/http/routes.ts`. Do not name files `<domain>.<endpoint>.ts`.
- Enforce auth/permissions in the handler; never rely on the client. Stripe webhooks are CSRF-exempt with signature verification.
- Read `process.env` only in `apps/api/src/app/config/`; log via `logger` from `@runsheet/observability` and never log secrets, tokens, or cookies.
