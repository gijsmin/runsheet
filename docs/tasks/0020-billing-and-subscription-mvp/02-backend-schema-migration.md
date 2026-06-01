# 02. Backend schema migration

## Goal

Create the three tables documented in
[0020 §Data Model Changes](../../specs/0020-billing-and-subscription-mvp.md):
`workspace_billing` (one row per workspace),
`stripe_events` (replay-protection / idempotency ledger),
and `billing_action_outbox` (post-commit Stripe action queue;
schema defined here, producers / worker implemented in tasks 10
and 23).

Backfill `workspace_billing` with `plan_key='free'` for every
existing workspace.

## Dependencies

- Task 01 (docs amendments).

## Scope

- Add `workspace_billing` table to the Drizzle schema with columns
  per spec §Data Model Changes:
  - `workspace_id uuid PK FK workspaces.id ON DELETE CASCADE`
  - `plan_key text NOT NULL DEFAULT 'free'`
  - `billing_interval text NULL`
  - `stripe_customer_id text NULL`
  - `stripe_subscription_id text NULL`
  - `subscription_status text NOT NULL DEFAULT 'free'`
  - `current_period_end timestamptz NULL`
  - `cancel_at_period_end bool NOT NULL DEFAULT false`
  - `over_limit bool NOT NULL DEFAULT false`
  - `last_synced_at timestamptz NULL`
  - `pending_plan_key text NULL` — scheduled-change target plan
  - `pending_interval text NULL` — scheduled-change target interval
  - `pending_effective_at timestamptz NULL` — typically `current_period_end`
  - `stripe_subscription_schedule_id text NULL` — Stripe Subscription Schedule id
  - `created_at timestamptz NOT NULL DEFAULT now()`
  - `updated_at timestamptz NOT NULL DEFAULT now()`
- Indexes:
  - PRIMARY KEY on `workspace_id` (one-to-one).
  - Partial UNIQUE on `stripe_customer_id WHERE NOT NULL`.
  - Partial UNIQUE on `stripe_subscription_id WHERE NOT NULL`.
  - Partial UNIQUE on `stripe_subscription_schedule_id WHERE NOT NULL`.
- Add `stripe_events` table:
  - `id uuid PK`
  - `stripe_event_id text NOT NULL UNIQUE`
  - `event_type text NOT NULL`
  - `received_at timestamptz NOT NULL DEFAULT now()`
  - `processed_at timestamptz NULL`
  - `processing_status text NOT NULL DEFAULT 'pending'`
  - `error_message_redacted text NULL`
- Index on `(processing_status, received_at)` for the reconciliation
  job.
- Add `billing_action_outbox` table (post-commit Stripe action queue;
  the producer wiring and worker live in tasks 10 and 23):
  - `id uuid PK DEFAULT gen_random_uuid()`
  - `workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE`
  - `action_type text NOT NULL`
  - `payload jsonb NOT NULL DEFAULT '{}'::jsonb`
  - `stripe_subscription_id text NULL`
	  - `status text NOT NULL DEFAULT 'pending'`
	    (`pending` / `processing` / `processed` / `failed` /
	    `exhausted`)
	  - `attempts integer NOT NULL DEFAULT 0`
	  - `next_retry_at timestamptz NOT NULL DEFAULT now()`
	  - `locked_at timestamptz NULL`
	  - `locked_by text NULL`
	  - `last_error_redacted text NULL`
	  - `created_at timestamptz NOT NULL DEFAULT now()`
	  - `updated_at timestamptz NOT NULL DEFAULT now()`
	  - `processed_at timestamptz NULL`
- Partial index on `(next_retry_at) WHERE status IN ('pending','failed')`
  for the outbox worker drain.
- Partial index on `(locked_at) WHERE status = 'processing'` so task
  23 can reclaim stale in-flight rows after the documented worker
  lease.
- Generate the Drizzle migration with `pnpm db:generate` (or the
  equivalent repo command).
- Add the data backfill in the same migration (or as a follow-up
  step in the same PR): insert a `workspace_billing` row with
  `plan_key='free'` and all defaults for every existing workspace.
  Idempotent: `ON CONFLICT (workspace_id) DO NOTHING`.

## Non-scope

- Plan-config constant (task 03).
- Resolvers, queries, mutations (tasks 04+).
- Webhook handler logic (task 07).
- `createWorkspace` extension to insert billing row (task 10) —
  this task only handles backfill of existing workspaces.
- The outbox **worker** implementation (task 23). This task only
  creates the table schema.
- The outbox **producers** (deactivation cancellation, scheduled-
  change cleanup) — wired in tasks 10 and 22.
- The `changeWorkspaceSubscriptionPlan` mutation (task 22). This
  task only adds the `pending_*` columns and the
  `stripe_subscription_schedule_id` column to `workspace_billing`.

## Implementation Notes

- Drizzle migration filenames are sequentially numbered; let the
  generator pick the slot.
- Use `text` for `plan_key`, `billing_interval`, `subscription_status`
  rather than Postgres enums; the application layer constrains
  values. Spec rationale: avoids migration churn when plan keys
  evolve.
- Use `pgEnum` only if existing conventions require it; otherwise
  prefer plain `text` with check constraints at the application
  layer.
- Backfill must run **after** the table exists in the same
  migration. Drizzle migrations support SQL in the `up` step;
  alternative is a small migration runner script.
- Make sure backfill is idempotent so re-running the migration on a
  partially-migrated environment is safe.
- No data backfill is needed for `stripe_events` (starts
  empty).

## Likely Files / Modules

- `apps/api/src/db/schema/workspace-billing.ts` (new)
- `apps/api/src/db/schema/stripe-events.ts` (new)
- `apps/api/src/db/schema/billing-action-outbox.ts` (new)
- `apps/api/src/db/schema/index.ts` (export the new schemas)
- `apps/api/src/db/migrations/<NNNN>_*.sql` (generated + backfill)

## Acceptance Criteria

- All three new tables exist in the schema and the generated
  migration.
- All documented columns, defaults, and indexes are present
  (including `pending_*` and `stripe_subscription_schedule_id` on
  `workspace_billing`, and `locked_at` / `locked_by` on
  `billing_action_outbox`).
- The migration applies cleanly on an empty database and on a
  database populated by the existing test fixtures.
- Backfill inserts a `free` billing row for every existing
  workspace; re-running the migration is a no-op due to
  `ON CONFLICT`.
- No new permission catalog entries (those come in task 04).

## Test Expectations

- Migration applies cleanly in CI (existing migration test covers
  this).
- Add a tiny migration smoke test: after migrating a fixture
  workspace, query `workspace_billing` and assert one row exists
  with `plan_key='free'`.

## Permission / Security Notes

- N/A (schema only).

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 03 builds the plan-config constant and entitlement-service
  shell that reads from `workspace_billing`.
- Task 10 extends `createWorkspace` to insert a billing row in the
  same transaction so new workspaces don't depend on backfill.
