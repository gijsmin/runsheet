# Phase 5 Future Work

Phase 5 of `claude-prioritized-roadmap.md` is explicitly optional and says
"Do not action now." This note records the items that were reviewed and left as
future work rather than implemented during the refactor pass.

## Deferred Metrics and Tests

- Measure GraphQL auth load only if latency data points to the two request-scope
  auth lookups. Do not weaken revocation semantics for speculative performance.
- Add a refresh-token rotation lock-in test when auth tests are next touched.
  The current behavior is already implemented and explained in code.

## Deferred CI and Tooling

- Extend required-env coverage to production stacks only after the environment
  differences and false-positive policy are agreed.
- Add a dashboard manual-deploy `codegen:check` precondition only if manual
  deploys from un-CI-checked branches become a real workflow.
- Promote remaining Biome warning rules only after reviewing current warning
  volume. TypeScript already backstops unused locals.

## Deferred Dashboard and UI Cleanup

- Split graphcache updates, DatePicker internals, sidebar navigation branches,
  and verify-email landing flows only when those areas are next touched for
  behavior or UI work.
- Do not split cohesive UI primitives just because they are large; keep the
  existing architecture unless a real second consumer or behavior change appears.

## Deferred Infra and Package Policy

- Document Cloud SQL HA trigger conditions and review Cloud Run sizing only with
  load, availability, or cost evidence.
- Keep `@runsheet/pubsub` on its current direct `zod` dependency unless a package
  boundary decision explicitly accepts coupling it to `@runsheet/validation`.

## Review Habits

Keep these as PR-review checks, not standalone refactor tasks:

- Do not add service, facade, use-case, manager, or DI layers.
- Do not move domain wrappers into `packages/ui`.
- Do not persist the marketing form without a product spec.
- Update observability redaction whenever new sensitive fields are introduced.
- Keep raw transaction `db` escape hatches narrow and reviewed.
- Avoid speculative indexes and cost/scale changes without evidence.
