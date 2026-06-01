# 07. Invitation resolvers

## Goal

Implement the workspace invitation lifecycle end-to-end: `inviteWorkspaceMember` (with revoke-and-resend), `acceptWorkspaceInvitation` (with email match + expiry + hashed-token lookup), `revokeWorkspaceInvitation`, and the `workspaceInvitations` query. Ship the invitation-token helpers (`generateInvitationToken`, `hashInvitationToken`), use `TOKEN_SECRET` for hashing, and keep the invitation mapper that derives the GraphQL status. Raw tokens never leave the server outside the production email flow.

## Context

Invitations are how new users join workspaces, and they are the only public-facing token in spec 0001. Per spec §Token/Code Handling for Invitations, raw tokens are surfaced once (in the production email) and stored only as `token_hash = hmacSha256(TOKEN_SECRET, raw)`. Re-invite is a revoke-and-resend with a fresh token. Accept enforces email match, expiry (14 days), and single-use semantics.

Sources of truth, cited by section name:

- [docs/specs/0001-core-foundation.md](../../specs/0001-core-foundation.md) §Token/Code Handling for Invitations (env var names, hashing rule, 14-day expiry, revoke-and-resend, surfacing rules), §Validation Rules (invite / accept / revoke), §State Transitions (workspace invitation), §Activity Log (`workspace.member_invited`, `workspace.invitation_revoked` with `reason`, `workspace.member_joined`).
- [docs/ai/CONVENTIONS.md](../../ai/CONVENTIONS.md) §Token and Code Conventions (raw values generated server-side, shown at most once; only the hash is persisted; rotation invalidates previous links; raw tokens / hashes never in activity / exports / logs).
- [docs/ai/AGENTS.md](../../ai/AGENTS.md) §Security Rules (raw tokens never persisted, logged, exported, included in activity metadata, or returned to clients beyond a single one-time render or send).
- [AGENTS.md](../../../AGENTS.md) §1 (`process.env` only in `apps/api/src/app/config.ts`; never log GraphQL variables, tokens, cookies, password hashes, refresh-token hashes, raw passwords), §8 (email normalization via `apps/api/src/modules/auth/helpers/email.ts` `normalizeEmail`).

Domain context: [docs/domains/workspaces.md](../../domains/workspaces.md).

`docs/specs/0001-core-foundation.md` is the source of truth. If this task file and the spec diverge, follow the spec and update this task file in a separate documentation correction.

## Files likely touched

Likely paths, to be adapted to existing repo conventions:

- `apps/api/src/modules/workspaces/mutations/{invite-workspace-member,accept-workspace-invitation,revoke-workspace-invitation}.ts`.
- `apps/api/src/modules/workspaces/queries/workspace-invitations.ts`.
- `apps/api/src/modules/workspaces/helpers/invitation-token.ts` — `generateInvitationToken()` (18 random bytes, exactly 24 base64url characters) and `hashInvitationToken(raw)` (24-character HMAC-SHA256 over `TOKEN_SECRET`).
- `apps/api/src/modules/workspaces/workspace-invitation.mapper.ts` — derives `WorkspaceInvitationStatus` from `accepted_at` / `revoked_at` / `expires_at` (`PENDING` / `ACCEPTED` / `REVOKED` / `EXPIRED`).
- `apps/api/src/app/config.ts` — parse `TOKEN_SECRET` in the zod schema. Production must reject empty/missing values rather than falling back.
- `packages/validation/src/index.ts` — zod schemas for `InviteWorkspaceMemberInput`. Portable; no Node-only imports.

If the repo has an existing module/repository/config/test naming convention, follow the existing convention over the suggested path.

## Required behavior

- **Helpers (`invitation-token.ts`):**
  - `generateInvitationToken()` returns an 18-byte random value encoded as exactly 24 base64url characters (Node `crypto.randomBytes` is allowed inside this server-only helper).
  - `hashInvitationToken(raw)` returns `base64url(HMAC_SHA256(TOKEN_SECRET, raw)).slice(0, 24)`. The helper reads the secret via the typed `env` export from `apps/api/src/app/config.ts` — not via `process.env` directly (AGENTS.md §1).
  - Helpers must never log the raw token or hash (AGENTS §Security Rules, AGENTS.md §11).

- **Config additions (in `apps/api/src/app/config.ts` only):**
  - Ensure `TOKEN_SECRET` requires a non-empty value when `NODE_ENV === 'production'`. **No fallback secret in production** — boot must fail with a clear error if missing or empty in production. Tests and development may use a fixed dev secret.
  - Add `EXPOSE_INVITATION_LINK_IN_PAYLOAD: z.coerce.boolean().default(false)`.
  - Surfacing of the raw token via `inviteLink` requires both `env.EXPOSE_INVITATION_LINK_IN_PAYLOAD === true` **and** `env.isProduction === false`. The production check is unconditional and does not depend on the flag.

- **`inviteWorkspaceMember(workspaceId, input)`:**
  - Requires `workspace.members.invite` (workspace-scoped guard from task 04).
  - Validate input via portable zod schema in `@runsheet/validation`: valid email; non-empty `roleId`.
  - Normalize email via the existing `normalizeEmail` helper at `apps/api/src/modules/auth/helpers/email.ts`.
  - `roleId` must reference a role where `scope = 'workspace'` and `deleted_at IS NULL`; if `is_system = false`, `workspace_id` must match the invitation's workspace. Roles with `scope = 'event'` are rejected.
  - If the target role is the Owner system workspace role, the caller must be an Owner (Owner-target rule).
  - Reject if the normalized email already has a non-removed workspace membership in this workspace.
  - **Revoke-and-resend:** if an active invitation exists for `(workspace_id, normalized email)` (not accepted, not revoked, not expired), revoke it with `reason = 'superseded_by_resend'` and record `workspace.invitation_revoked` before inserting the new row. **Both writes (and the new insert) happen in a single transaction.**
  - Generate a fresh raw token via `generateInvitationToken()`; compute `token_hash = hashInvitationToken(raw)`; insert the new `workspace_invitations` row with `expires_at = now() + 14 days` and `invited_by = caller`.
  - Write `workspace.member_invited` activity with `{ invited_email, role_id, expires_at }`. Never include the raw token or hash (CONVENTIONS §Token and Code Conventions, AGENTS §Security Rules).
  - Returns `InviteWorkspaceMemberPayload`:
    - Production: `{ invitation, emailSent }` — `invitation` resolves to the `WorkspaceInvitation` GraphQL shape (no `token_hash` exposed); the raw token is never returned.
    - Dev/test (only when `env.EXPOSE_INVITATION_LINK_IN_PAYLOAD === true` AND `env.isProduction === false`): payload may extend with `inviteLink`. The `inviteLink` is composed in-resolver and **never logged**.

- **`acceptWorkspaceInvitation(token)`:**
  - Any authenticated user.
  - Compute `hashInvitationToken(token)` and look up by `token_hash` (unique index). Constant-time comparison happens at the DB level via the unique index lookup.
  - Reject if `revoked_at IS NOT NULL`, `accepted_at IS NOT NULL`, or `expires_at <= now()`.
  - The accepting user's email (normalized) must equal `invitations.email`.
  - In one transaction: create a `workspace_memberships` row with `status = 'active'`, `joined_at = now()`, `role_id = invitations.role_id`; set the invitation's `accepted_at = now()` and `accepted_by = user.id`; write `workspace.member_joined` activity with `{ invitation_id, role_id }`.
  - Reject if the user already has a non-removed membership in this workspace.

- **`revokeWorkspaceInvitation(invitationId)`:**
  - Requires `workspace.members.invite` per spec §Permission Rules.
  - Must not already be accepted. Sets `revoked_at = now()` and records `workspace.invitation_revoked` with `{ reason: 'manual' }`. State change + activity row run in one transaction.

- **`workspaceInvitations(workspaceId, includeAccepted?, includeRevoked?)`:**
  - Requires `workspace.members.view`.
  - Returns mapped `WorkspaceInvitation` rows. **`token_hash` and any raw token are never exposed.** `WorkspaceInvitation.status` is derived: `ACCEPTED` if `accepted_at` set, else `REVOKED` if `revoked_at` set, else `EXPIRED` if `expires_at <= now()`, else `PENDING`.

- **General constraints:**
  - Per-resolver files own input parsing, DB calls (via repos from task 03), helpers, errors, and response mapping (AGENTS.md §5). No service / use-case / facade layer.
  - Typed GraphQL errors use stable `extensions.code` values (e.g. `INVITATION_EXPIRED`, `INVITATION_EMAIL_MISMATCH`, etc., named per project convention).
  - Raw tokens, hashes, email contents, and `inviteLink` never appear in logs or activity metadata.
  - Logger calls use the `{ msg: "..." }` form per AGENTS.md §11.
  - Validation schemas in `@runsheet/validation` remain portable for 0004's `zodResolver`.

## Out of scope

- Sending the invitation email. The resolver may compose the link with the raw token; SMTP / provider integration is not in spec 0001 and is deferred.
- Event memberships (task 08).
- Cross-cutting activity audit (task 09).
- 0002 files/media and 0004 dashboard implementation (`react-hook-form` + `zodResolver` wiring, `@runsheet/ui` primitive usage including `EmptyState`, `Field`, `Spinner`).

## Acceptance criteria

- [ ] `inviteWorkspaceMember`, `acceptWorkspaceInvitation`, `revokeWorkspaceInvitation`, and `workspaceInvitations` exist as per-handler files and are composed into the workspaces slice.
- [ ] `generateInvitationToken` and `hashInvitationToken` exist and are the only places raw tokens are produced / hashed. Neither logs.
- [ ] Config validation rejects empty/missing `TOKEN_SECRET` at boot when `NODE_ENV === 'production'`. Boot succeeds in development / test with a configured value or a dev default.
- [ ] Production GraphQL payloads never include the raw token, even if `EXPOSE_INVITATION_LINK_IN_PAYLOAD === true`. The production guard is an unconditional `env.isProduction === false` check, not just the flag.
- [ ] Dev/test payloads include `inviteLink` only when both `env.EXPOSE_INVITATION_LINK_IN_PAYLOAD === true` and `env.isProduction === false`.
- [ ] Re-invite revokes the existing active invitation for `(workspaceId, normalizedEmail)` with `reason = 'superseded_by_resend'` and inserts the new invitation row in a single transaction.
- [ ] Accept enforces token hash lookup, email match (via `normalizeEmail`), expiry, single-use; on success creates the membership and writes `workspace.member_joined` in one transaction.
- [ ] `workspaceInvitations` never exposes `token_hash` or raw tokens; status is derived from `accepted_at` / `revoked_at` / `expires_at`.
- [ ] Each mutation writes the canonical activity row inline OR leaves a `TODO(0001-09)` marker citing the exact activity type. Activity metadata never contains the raw token, hash, or email body (only `invited_email`, role id, and `expires_at` are recorded on `workspace.member_invited`).
- [ ] Typed GraphQL errors use stable `extensions.code` values; no raw DB or implementation messages leak.
- [ ] Email comparison uses the existing `normalizeEmail` helper; no second normalization rule is introduced.
- [ ] Validation schemas in `@runsheet/validation` are portable (no DB / fetch / request-context / Node-only imports).
- [ ] **Concurrency-sensitive paths verified:** re-invite is safe under concurrent requests (revoke + insert atomic); accept is idempotency-safe / double-submit safe (a second accept with the same token fails).
- [ ] Implementation remains within this task's scope and does not implement later tasks.
- [ ] Existing project conventions are followed over suggested paths when they differ.
- [ ] Targeted tests for this task are added or explicitly deferred with a reason.

## Test expectations

Mapped to spec §Test Plan bullets:

- **Unit (no DB):** invitation token round-trip — `hashInvitationToken` is deterministic; different secret → different hash.
- **Config:** boot rejects empty / missing `TOKEN_SECRET` when `NODE_ENV === 'production'`; succeeds otherwise.
- **Invite path:**
  - `inviteWorkspaceMember` uses `roleId`; cross-workspace and deleted custom roles rejected; roles with `scope = 'event'` rejected.
  - Owner-target rule: inviting Owner role requires the caller to be Owner.
  - Re-invite revokes existing active invitation (`reason = 'superseded_by_resend'`) and creates a new one.
  - Active membership already exists for email → rejected.
- **Accept path:**
  - Valid token creates an active workspace membership; second accept with the same token fails.
  - Expired / revoked / already-accepted / mismatched-email tokens fail with the appropriate `extensions.code`.
  - No automatic event membership is created on accept.
- **Revoke path:**
  - `revokeWorkspaceInvitation` rejects an already-accepted invitation; sets `revoked_at` and records `workspace.invitation_revoked` with `reason: 'manual'`.
- **Read side:**
  - `workspaceInvitations` never exposes raw tokens or hashes; derived status matches `accepted_at` / `revoked_at` / `expires_at`.
- **Production payload contract:** in `NODE_ENV === 'production'`, `inviteLink` is absent from the payload even when `EXPOSE_INVITATION_LINK_IN_PAYLOAD === true`.

Product tests are co-located under `apps/api/src/modules/workspaces/` and `apps/api/src/modules/invitations/` per AGENTS.md §13; DB-dependent tests use `*.integration.test.ts` and the shared helpers for `TEST_DATABASE_URL` setup/skips.

## Dependencies on earlier tasks

- 03. Repository layer — `workspace-invitations`, `workspace-memberships`, `roles`, `activity-log` repos.
- 04. Permission helpers, guards, and loaders — workspace permission guard, Owner-target rule.
- 05. GraphQL SDL — `InviteWorkspaceMemberPayload`, `AcceptWorkspaceInvitationPayload`, `WorkspaceInvitation`, `WorkspaceInvitationStatus` enum.
- 06. Workspace, role, and member-management resolvers — workspaces module skeleton, `mapper.ts`, `role.mapper.ts`, `member.mapper.ts`, slice composer.
