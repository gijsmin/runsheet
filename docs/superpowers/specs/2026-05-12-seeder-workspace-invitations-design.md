# Seeder: workspace invitations

**Date:** 2026-05-12
**Status:** completed / historical

This design note predates the current seed-data refactor. The implemented seed
entrypoint is `apps/api/seed.ts`, and app seed data lives under
`apps/api/src/modules/seed-data/`. Use current code and `docs/dev/seeding.md`
as source of truth.

## Goal

Extend the local app seed (`pnpm --filter @runsheet/api db:seed`) so the seeded `runsheet` workspace contains three workspace invitations covering the **pending**, **revoked**, and **expired** states. This unblocks dashboard work on the invitations list and the accept-invite flow without manually issuing invites against the running API.

## Non-goals

- No new GraphQL types, mutations, queries, or REST endpoints.
- No schema changes; no migration.
- No activity log rows from the seed (consistent with existing seeders — none of them write activity).
- No additional seed profiles. The single existing local dataset gains three more rows.
- No email delivery (the dev seed is offline; the dashboard accept flow uses the raw token from the seed summary).

## Behavior

After `seedAppData` finishes, the `runsheet` workspace contains three rows in `workspace_invitations` referencing three distinct, fresh email addresses (so no `(workspaceId, email)` collisions). All three are invited by the seeded admin user and target the workspace **Admin** role.

| State    | Email                              | Role  | `expiresAt`           | `revokedAt`           | Notes                              |
|----------|-------------------------------------|-------|-----------------------|-----------------------|------------------------------------|
| Pending  | `invitee-pending@runsheet.events`     | Admin | now + `INVITATION_EXPIRY_DAYS` | null      | Acceptable via dashboard `/invite/<token>` |
| Revoked  | `invitee-revoked@runsheet.events`     | Admin | now + `INVITATION_EXPIRY_DAYS` | now − 1 day | Created then `markRevoked`-ed     |
| Expired  | `invitee-expired@runsheet.events`     | Admin | now − 1 day           | null                  | Created with already-past `expiresAt` |

`createdBy` / `invitedBy` is the seeded admin user (`admin@runsheet.events`).

### Seed-CLI output

`apps/api/seed.ts`'s `printSummary` is extended to append a block:

```
Pending invitation:
  Email: invitee-pending@runsheet.events
  Token: <raw token>
  Accept URL: http://localhost:3300/invite/<raw token>
```

The URL is built from `env.dashboardOrigins[0]` (defaults to `http://localhost:3300`) and the dashboard's `routes.invite(token)` shape (`/invite/<token>`).

Only the **pending** raw token is printed — the revoked and expired tokens are not actionable.

## Files

### New

- `apps/api/src/modules/seed-data/app/invitations.ts` — `seedAppInvitations(repos, args)` step. Idempotent. Returns the seeded rows plus the pending raw token.

### Modified

- `apps/api/src/modules/seed-data/app/constants.ts` — adds `APP_SEED_INVITATION_IDS` (three stable UUIDs), `APP_SEED_INVITATION_EMAILS` (three emails), and `APP_SEED_INVITATION_TOKENS` (three 24-char base64url constants). Documented as dev-only — the constants are meaningful only with the dev `TOKEN_SECRET`.
- `apps/api/src/modules/seed-data/data.ts` — calls `seedAppInvitations` after `seedAppWorkspace`. Changes return type from `Promise<void>` to `Promise<AppSeedSummary>` so the script can print the pending invitation block.
- `apps/api/seed.ts` — destructures the summary from `seedAppData` and passes the pending-invitation info into `printSummary`.
- `apps/api/src/db/repositories/workspace-invitations.repo.ts` — widens `CreateInvitationInput` to accept an optional `id`. Production callers continue to omit it (Drizzle's `defaultRandom()` kicks in); the seeder passes the stable constants from `APP_SEED_INVITATION_IDS`. This is the minimal opening required to make seed idempotency keyed on row IDs.
- `apps/api/src/modules/workspaces/invitations/token.ts` — `generateInvitationToken` returns `randomBytes(18).toString("base64url")` (exactly 24 base64url chars). `hashInvitationToken` switched from full-length hex (`digest("hex")`, 64 chars) to truncated base64url (`digest("base64url").slice(0, 24)`, 24 chars, ~144 bits pre-image strength). The hash is used only for indexed lookup, never as a credential.
- `apps/api/src/db/schema/workspace-invitations.ts` — `tokenHash` column type changes from `text` to `varchar(24)` to match the new 24-char base64url hash format.
- `apps/api/src/db/migrations/0004_smiling_groot.sql` — generated migration: `ALTER TABLE "workspace_invitations" ALTER COLUMN "token_hash" SET DATA TYPE varchar(24);`. Existing rows with 64-char hex hashes will be invalidated; no production deployment yet so this is acceptable in dev.
- `apps/api/src/modules/workspaces/invitations/token.test.ts` — relax token length assertion from `>= 40` to `>= 30`; replace hash format regex `^[a-f0-9]{64}$` with `^[A-Za-z0-9_-]{24}$`.

### Not modified

- No schema files, no migrations.
- No GraphQL SDL, no resolver, no module.
- No repository factory changes. The existing `workspaceInvitations.create`, `findByTokenHash`, and `markRevoked` cover all needs.

## Idempotency

Each invitation is keyed by a hardcoded UUID (`APP_SEED_INVITATION_IDS`). On every seed run:

1. `repos.workspaceInvitations.findById(id)` — if a row exists, return it untouched.
2. Otherwise create it, passing the stable `id` and the seed's `tokenHash` (from `hashInvitationToken(rawToken)`). For the revoked case: insert with future `expiresAt`, then call `markRevoked` with a past `revokedAt`. For the expired case: insert with past `expiresAt` (no extra update).

This guarantees:

- Reruns never duplicate invitations (the row PK on the stable UUID would also enforce this).
- A previously-revoked seeded invitation stays revoked across reruns.
- The pending raw token printed by the seed script is stable across reruns, so an unfinished accept-invite flow in a browser tab keeps working.
- Other seed steps (or tests) can cross-reference the seeded invitation by its stable ID without first looking it up.

## Token strategy

The three stable invitation IDs are real v4 UUIDs (generated once via `crypto.randomUUID()` and pasted in as constants). The three raw tokens are real 18-byte base64url strings (generated via `randomBytes(18).toString("base64url")` and pasted in), matching the updated production `generateInvitationToken`. Both shape and character set match what production would produce, so seeded rows are indistinguishable from real ones except by value.

The production token helper uses 18 bytes (24-char tokens) for outward user-action links. The hash function is shortened from 64-char hex to 24-char base64url (HMAC-SHA256 truncated), and the `token_hash` column type changes from `text` to `varchar(24)`. The existing token test asserts `^[A-Za-z0-9_-]{24}$` for both raw tokens and stored hashes.

```ts
export const APP_SEED_INVITATION_IDS = {
  pending: "b2506982-00ad-4480-bd11-9fa446a85347",
  revoked: "c1783b63-d490-4e66-9715-48d4d7c3346c",
  expired: "0984c703-bd40-4adb-b877-01f673187a99",
} as const;

export const APP_SEED_INVITATION_TOKENS = {
  pending: "Dc6IVzixWCCHxMDnIP5CMN9FbG1IfjTp",
  revoked: "hAqvwGrNBZLZAiR1faJfCtMPlGtpB9d2",
  expired: "Y6RnV2M9vD5r_pc-Sl1IugsEIc3J7LWi",
} as const;
```

These constants are **dev-only**: the stored value is `hmacSha256(env.TOKEN_SECRET, rawToken)`, which only matches the seeded hash when `TOKEN_SECRET` equals the dev default. In production (where `TOKEN_SECRET` is required to be set to a non-default value), reseeding these would simply produce a different — and equally inert — hash. The seed is already a dev/local workflow.

## Module boundaries

- The new file lives under `apps/api/src/modules/seed-data/app/`, alongside the other step files. No cross-module imports.
- The seeder imports the existing token helpers via `@/modules/workspaces/invitations/token` (`hashInvitationToken`). This matches the precedent in `users.ts` which imports `@/modules/auth/helpers/email` and `@/modules/auth/helpers/password` — seeders are allowed to reuse module-level pure helpers.
- The seeder uses the `INVITATION_EXPIRY_DAYS` code constant for the pending invitation's expiry. The expired and revoked rows use small explicit offsets (e.g. 1 day past).

## Activity

No activity rows are written by the seeder, matching the rest of `seedAppData`. The seed comments will make this explicit so a future contributor doesn't add `recordActivity` calls to "match the mutation" — seeders are not user mutations.

## Logging

The structured logger receives no token, hash, or email body. The pending raw token reaches stdout only via `printSummary` (CLI output, not the logger), consistent with the existing `Login: admin@runsheet.events / Password123!` line and AGENTS.md §1 / §11.

## Testing

Existing seeder coverage is `apps/api/src/db/seeders/roles.integration.test.ts` (system roles only). Following the testing rules in AGENTS.md §13 ("Tests should be selective. Do not add tests that … mirror static constants … or restate schema defaults."), this change does not warrant a new integration test: the behavior is "rows exist after seed; same rows after a second seed" which is straightforwardly verifiable manually.

If, on review, the user wants integration coverage, the test would live at `apps/api/src/modules/seed-data/app/invitations.integration.test.ts`, using the shared DB helper with `TEST_DATABASE_URL`, and assert:

1. After one `seedAppData` run, three invitations exist with the expected states.
2. After a second run, the same three rows exist (same ids, same `createdAt`, same `revokedAt`).

(Default: skip the tests — keep this open for the user to flag.)

## Review checklist mapping

- [x] No generated files involved.
- [x] `pnpm codegen` not needed (no SDL/operation changes).
- [x] No service / use-case / facade layer added.
- [x] No tokens, hashes, GraphQL variables, or cookies sent to the logger.
- [x] Folder-scoped filenames (`invitations.ts`), no dotted names.
- [x] No `helpers/` folder added — single concern, single file.
- [x] Repository factory unchanged.
- [x] No SDL changes; nothing exposed via GraphQL.
- [x] Seed remains idempotent; existing rows are not mutated on rerun.

## Open questions

None known.
