# 05. Backfill all event slugs (dropped)

## Status

Dropped in the current implementation.

## Why This Task Was Dropped

The original readiness plan assumed existing event rows without slugs and called
for an idempotent one-time backfill script between the nullable-slug migration
and the `NOT NULL` migration. During implementation, 0024 was still greenfield:
there were no production event rows or legacy UUID event URLs to preserve.

Because of that, the committed implementation uses only generated migrations:

1. Add nullable `events.slug` plus the unique `(workspace_id, slug)` index.
2. Ensure `createEvent` and seed/test paths always write slugs.
3. Flip `events.slug` to `NOT NULL`.

No `apps/api/src/modules/events/scripts/backfill-event-slugs.ts` script exists,
and no release runbook step is required for current environments.

## Guardrail

Do not apply the `NOT NULL` slug migration to an environment that already has
legacy event rows without assigning slugs to those rows first. If such an
environment ever exists, create a new explicit migration/backfill plan for that
environment instead of reviving this historical task by assumption.
