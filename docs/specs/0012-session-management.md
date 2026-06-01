# Session Management

## Status

shipped

## Audit notes (2026-05-21)

- Final status: `shipped`.
- Evidence: `auth_sessions` schema includes `city` and `country`
  columns at `apps/api/src/db/schema/auth-sessions.ts` (migration
  `0002_breezy_wolfsbane.sql`); IP geolocation extraction in
  `apps/api/src/modules/auth/helpers/sessions.ts`; query
  `apps/api/src/modules/auth/queries/my-active-sessions.ts`;
  mutations
  [apps/api/src/modules/auth/mutations/revoke-session.ts](../../apps/api/src/modules/auth/mutations/revoke-session.ts)
  and `revoke-all-other-sessions.ts`; integration tests
  `my-active-sessions.integration.test.ts`,
  `revoke-session.integration.test.ts`,
  `revoke-all-other-sessions.integration.test.ts`,
  `session-revocation.logging.test.ts`; dashboard surface
  `apps/dashboard/src/modules/account/components/sessions-tab.tsx`
  with helper tests `parse-user-agent.test.ts`,
  `format-session-row.test.ts`, `session-error-map.test.ts`,
  `session-mutation-refetch.test.ts`.
- Remaining gaps: none material.

## Context

The auth model already stores active sessions in `auth_sessions`
(`apps/api/src/db/schema/auth-sessions.ts`) with `userId`, hashed
`refreshTokenHash`, `expiresAt`, `revokedAt`, `userAgent`, `ipAddress`,
and the standard timestamps. Logout sets `revokedAt`; auth loading
rejects revoked sessions; refresh fails for revoked sessions. The
repository already exposes
`repos.authSessions.revokeAllForUser(userId)` (currently unused outside
internal helpers).

[docs/dev/auth.md](../dev/auth.md) lists "Logout-all (future)" and
"Password change / session invalidation (future)" as known limitations.

This spec exposes session visibility and revocation through GraphQL and
the dashboard so a user can:

- See their active sessions.
- Revoke a single session (sign out of one device).
- Revoke all other sessions in one action.

The spec coordinates with
[0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md)
so password change has a working "Sign out of other sessions" affordance
and the password reset flow invalidates every session as a side effect.

Affected personas: every authenticated user.

## Goals

- Expose a `myActiveSessions` query returning the caller's active
  sessions (non-revoked, non-expired), with enough metadata for the user
  to recognize each device.
- Identify the current session in the response so the UI can mark it
  ("Current") and prevent it from offering an accidental revoke action;
  the API still permits self-revoke for backend symmetry, but no UI path
  calls it.
- Add a `revokeSession(sessionId)` mutation that the caller can use to
  revoke one of their own sessions (the current session is allowed but
  clears auth cookies on the same response).
- Add a `revokeAllOtherSessions` mutation that revokes every session
  except the caller's current one.
- Add the active-sessions panel to the existing global account dialog Sessions
  tab opened with `?account=sessions`, matching the account-dialog model from
  0009 and the password tab filled by
  [0011-password-reset-and-password-change.md](0011-password-reset-and-password-change.md).
- Coordinate cleanly with the password-change flow that already wants to
  invoke "Sign out of other sessions" as a side effect.
- Provide i18n strings under the existing `account.*` namespace.

## Non-Goals / Out of Scope

- **Trusted-device flagging / device names users can edit.** Future.
  The displayed name is derived from `userAgent`.
- **Third-party GeoIP databases or lookups.** Geolocation comes from
  Cloudflare edge headers (`CF-IPCountry`, `CF-IPCity`) captured at
  session creation; no MaxMind / IP2Location / runtime IP→geo service is
  introduced. When the API is reached without Cloudflare in front (local
  dev, direct origin, future non-CF environments), the headers are
  absent and the session row stores `null` for both fields. Refresh-path
  rotation does not update geolocation.
- **Cross-user session listings (e.g. admin sees a user's sessions).**
  Future and gated by future workspace-admin permissions.
- **Persistent device fingerprinting.** Future.
- **Multi-tab refresh-race grace window.** Auth.md tracks this
  separately; out of scope here.
- **Token rotation auditing trail.** Out of scope; covered by the
  existing refresh rotation in `/auth/refresh`.
- **A new permission key.** Session management is a per-user concern;
  permission is implicit ("the caller's own sessions only").

## Product Docs Consulted

- [docs/README.md](../README.md)
- [docs/product/mvp.md](../product/mvp.md) §Authentication
- [docs/product/glossary.md](../product/glossary.md) — user

## Domain Docs Consulted

- [docs/dev/auth.md](../dev/auth.md)
- [docs/dev/operating-manual.md](../dev/operating-manual.md) §1, §8, §11
- [docs/domains/users-roles-and-permissions.md](../domains/users-roles-and-permissions.md)
- [docs/ai/CONVENTIONS.md](../ai/CONVENTIONS.md)

## Decisions Applied

- **Read uses an existing repo capability.** The `authSessions` repo
  already filters revoked sessions on the auth-loading path; this spec
  adds a small `listActiveByUser({ userId, now })` method that returns
  rows where `revoked_at IS NULL AND expires_at > now`, ordered
  `createdAt DESC, id DESC`, capped at 25 rows.
- **No new table.** All required fields exist on `auth_sessions`.
- **No new permission key.** The mutations target `ctx.user.id` only.
- **Current-session identification.** The GraphQL context already
  resolves `ctx.session.id`. The mapper projects `isCurrent` onto each
  returned row.
- **`revokeSession` is atomic.** A new repo method
  `revokeByIdForUser({ id, userId, now })` performs a single conditional
  UPDATE `WHERE id = $id AND user_id = $userId AND revoked_at IS NULL
  RETURNING *`. The resolver returns
  `{ success: true, signedOutCurrent }` (the payload omits the row
  itself; the dashboard refetches `myActiveSessions` on success).
  Missing / foreign / expired / already-revoked sessions all map to
  `NOT_FOUND` (no enumeration oracle). When
  `sessionId === ctx.session.id`, the resolver additionally calls
  `clearAccessCookie(reply)` and `clearRefreshCookie(reply)`. The UI
  never reaches this branch from the Sessions tab — the current row has
  no inline action — but backend tests exercise it for symmetry.
- **`revokeAllOtherSessions`** consumes the existing repo method
  `revokeAllForUserExceptSession({ userId, sessionId, now })`. Returns
  `{ revokedCount: Int! }`. Current session continues to function.
- **Password-reset / password-change coordination.** 0011 is already
  implemented: `resetPassword` calls `revokeAllForUser(userId)` and
  `changePassword` calls `revokeAllForUserExceptSession(...)`
  **unconditionally**, ignoring the optional UI flag
  `signOutOtherSessions`. 0012 only consumes the existing helpers; it
  adds nothing on the password side.
- **Display fields.** `AuthSessionInfo` (used only by
  `myActiveSessions`) exposes `id`, `userAgent` (raw, nullable),
  `ipAddress` (raw, nullable), `createdAt`, `expiresAt`, `isCurrent`.
  **The mapper writes an explicit object literal — never `...row` — so
  `refreshTokenHash`, `revokedAt`, `userId`, and `updatedAt` cannot
  leak.** `revokeSession` returns
  `{ success: Boolean!, signedOutCurrent: Boolean! }`; it does not echo
  the revoked row.
- **Device-label parsing is dashboard-only.** Backend returns the raw
  `userAgent` string; the dashboard renders the device label via
  `ua-parser-js` to produce a `Platform · Browser` label plus a device
  type hint (`mobile` / `tablet` / `desktop`) used to pick a row icon.
- **Cloudflare geolocation capture.** `issueSession` reads
  `cf-ipcountry` and `cf-ipcity` from the request headers alongside the
  raw IP / user-agent and persists them on the new `auth_sessions.city`
  / `auth_sessions.country` columns. Non-string header shapes coerce to
  `null`. The fields are exposed via `AuthSessionInfo.city` /
  `AuthSessionInfo.country`. Pre-existing rows have `NULL` for both.
  Refresh rotation does not touch geolocation: a session keeps the
  city/country it was created with.
- **UA / IP capture on session creation.** `issueSession` is updated to
  accept the Fastify request and set
  `userAgent = request.headers["user-agent"] ?? null` and
  `ipAddress = request.ip ?? null` on the inserted row. The two callers
  (`login`, `register`) pass the request through. **The refresh-rotation
  path is unchanged** — `rotateRefreshByHash` UPDATEs only
  `refresh_token_hash`, `expires_at`, and `updated_at`, so UA/IP are
  preserved by construction. A rotated refresh remains the same session
  and keeps its original device label. No schema change. Sessions
  created before this spec continue to surface as "Unknown device" with
  no IP until the user signs in again.
- **Structured logging.** Session revocation events are user-scoped and
  logged via the structured logger only, mirroring 0011. Log payloads
  MUST NOT include `sessionId`, `userAgent`, or `ipAddress` in any form.
  Failure paths log `ok: false` with a coarse `reason` enum.
- **Rate limiting (conditional).** Confirm during implementation whether
  the existing auth GraphQL bucket applies broadly to authenticated
  mutations or is scoped only to unauthenticated auth flows (`Login`,
  `Register`, `RequestPasswordReset`, `ResetPassword`). If the existing
  bucket already covers authenticated mutations such as
  `ChangePassword`, add `RevokeSession` and `RevokeAllOtherSessions` to
  it. If the bucket is unauthenticated-only, either add a new
  authenticated bucket at ~30/min/IP for session-management mutations or
  skip rate limiting for MVP. The legitimate-user UX cost of
  rate-limiting many sequential revoke clicks must not exceed the
  abuse-vector cost.
- **i18n keys under the existing `account.*` namespace.**

## Data Model Changes

Two nullable text columns are added to `auth_sessions` to store
Cloudflare-provided geolocation captured at session creation:

- `city: text` — value of the `cf-ipcity` request header (`null` when
  Cloudflare is not in front of the API or the IP Geolocation feature is
  disabled for the zone).
- `country: text` — value of the `cf-ipcountry` request header (ISO
  3166-1 alpha-2 country code, e.g. `NL`).

Existing rows are not backfilled; pre-existing sessions render without a
location label until the user signs in again.

Two small repository additions (not schema changes):

- `listActiveByUser({ userId, now })` — returns up to 25 active,
  unexpired sessions ordered newest-first.
- `revokeByIdForUser({ id, userId, now })` — single conditional UPDATE
  that revokes a row only if it belongs to the caller and is still
  active. Returns the updated row or `null`.

A third repo method, `revokeAllForUserExceptSession({ userId, sessionId,
now })`, already exists at
`apps/api/src/db/repositories/auth-sessions.repo.ts`. This spec consumes
it unchanged.

## API or Handler Changes

### New GraphQL surface

```graphql
type AuthSessionInfo {
  id: ID!
  userAgent: String
  ipAddress: String
  city: String
  country: String
  isCurrent: Boolean!
  createdAt: DateTime!
  expiresAt: DateTime!
}

type RevokeAllOtherSessionsPayload {
  revokedCount: Int!
}

type RevokeSessionPayload {
  success: Boolean!
  signedOutCurrent: Boolean!
}

extend type Query {
  myActiveSessions: [AuthSessionInfo!]!
}

extend type Mutation {
  revokeSession(sessionId: ID!): RevokeSessionPayload!
  revokeAllOtherSessions: RevokeAllOtherSessionsPayload!
}
```

After editing SDL at `apps/api/schema/auth.schema.graphql`, run
`pnpm codegen`.

### Backend handler behavior

`myActiveSessions`:

1. `requireAuth(ctx)`.
2. Fetch via
   `repos.authSessions.listActiveByUser({ userId: ctx.user.id, now: new Date() })`.
3. Map each row through `toAuthSessionInfo(row, currentSessionId)`:
   - returns an explicit object literal naming `id`, `userAgent`,
     `ipAddress`, `city`, `country`, `createdAt`, `expiresAt`, and
     `isCurrent = (row.id === currentSessionId)`.

`revokeSession`:

1. `requireAuth(ctx)`. Verify the assertion narrows `ctx.session`; if it
   does not, add an explicit authenticated-session guard before reading
   `ctx.session.id`.
2. Parse `sessionId` via `z.string().uuid()`; on failure throw
   `ApiError("INVALID_INPUT", "sessionId must be a UUID", { path: ["sessionId"] })`.
3. Call
   `ctx.repos.authSessions.revokeByIdForUser({ id: sessionId, userId: ctx.user.id, now: new Date() })`.
4. If the repo returns `null`, throw
   `ApiError("NOT_FOUND", "Session not found")`.
5. If `row.id === ctx.session.id`, call `clearAccessCookie(ctx.reply)`
   and `clearRefreshCookie(ctx.reply)`; set `signedOutCurrent = true`.
   Else `signedOutCurrent = false`.
6. Log success via the structured logger:
   `{ event: "auth.session_revoked", actorUserId, isCurrent: signedOutCurrent, ok: true, msg: "auth.session_revoked" }`.
7. Return `{ success: true, signedOutCurrent }`. The revoked row is not
   echoed back.
8. Failure paths log
   `{ event: "auth.session_revoke_failed", actorUserId, reason: "not_found" | "invalid_input", ok: false, msg: "auth.session_revoke_failed" }`.

`revokeAllOtherSessions`:

1. `requireAuth(ctx)`.
2. Call
   `repos.authSessions.revokeAllForUserExceptSession({ userId: ctx.user.id, sessionId: ctx.session.id, now: new Date() })`.
3. Log
   `{ event: "auth.sessions_revoked_others", actorUserId, revokedCount, ok: true, msg: "auth.sessions_revoked_others" }`.
4. Return `{ revokedCount }`.

### Repository additions

```ts
// apps/api/src/db/repositories/auth-sessions.repo.ts

listActiveByUser: ({ userId, now }: { userId: string; now: Date }): Promise<AuthSession[]> =>
  db
    .select()
    .from(authSessions)
    .where(
      and(
        eq(authSessions.userId, userId),
        isNull(authSessions.revokedAt),
        gt(authSessions.expiresAt, now),
      ),
    )
    .orderBy(desc(authSessions.createdAt), desc(authSessions.id))
    .limit(25),

revokeByIdForUser: async ({ id, userId, now }: {
  id: string;
  userId: string;
  now: Date;
}): Promise<AuthSession | null> => {
  const rows = await db
    .update(authSessions)
    .set({ revokedAt: now, updatedAt: now })
    .where(
      and(
        eq(authSessions.id, id),
        eq(authSessions.userId, userId),
        isNull(authSessions.revokedAt),
        gt(authSessions.expiresAt, now),
      ),
    )
    .returning();
  return rows[0] ?? null;
},
```

### UA / IP / geolocation capture on session creation

Update `apps/api/src/modules/auth/helpers/sessions.ts` so
`issueSession` accepts the Fastify request and writes the following on
the inserted row:

- `userAgent = request.headers["user-agent"] ?? null`
- `ipAddress = request.ip ?? null`
- `city = readHeader(request.headers["cf-ipcity"])`
- `country = readHeader(request.headers["cf-ipcountry"])`

where `readHeader` coerces `string | string[] | undefined` to a non-empty
`string | null`. Update the two callers
`apps/api/src/modules/auth/mutations/login.ts` and
`apps/api/src/modules/auth/mutations/register.ts` to pass the request
through (already done for UA/IP).

The refresh path (`apps/api/src/modules/auth/routes/refresh.ts`) is not
modified. `rotateRefreshByHash` already UPDATEs only
`refreshTokenHash`, `expiresAt`, and `updatedAt` — UA, IP, city, and
country are preserved by construction. A rotated refresh remains the
same session/device with its original geolocation.

Schema change: two nullable text columns (`city`, `country`) added via a
new Drizzle migration. No data backfill.

### Dashboard GraphQL documents

Under `apps/dashboard/src/graphql/`:

- `queries/my-active-sessions.ts`.
- `mutations/revoke-session.ts`.
- `mutations/revoke-all-other-sessions.ts`.

Hooks live under `apps/dashboard/src/modules/account/api/`:

- `use-my-active-sessions.ts`
- `use-revoke-session.ts`
- `use-revoke-all-other-sessions.ts`

The two mutation hooks re-execute `MyActiveSessionsQuery` with
`requestPolicy: "network-only"` on success.

## Permissions

Backend authorization is mandatory.

| Action | Auth | Scope | Notes |
|---|---|---|---|
| `myActiveSessions` | required | global | returns caller's own sessions only |
| `revokeSession` | required | global | atomic conditional UPDATE; missing / foreign / expired / already-revoked all map to `NOT_FOUND` |
| `revokeAllOtherSessions` | required | global | targets caller's sessions only; current session always preserved |

No new permission catalog entries.

Self-lockout considerations:

- Revoking the current session via `revokeSession` clears both auth
  cookies on the same response. The dashboard does not call this path
  from the Sessions tab (the current row has no inline button). It
  remains available for backend symmetry.
- `revokeAllOtherSessions` never revokes the current session.
- The user cannot lock themselves out beyond the documented behavior.

## Activity Log

Per [docs/domains/activity.md §Workspace Boundary](../domains/activity.md),
session events are user-scoped and are logged via the structured logger
only, mirroring 0011. No `activity_log` rows are written.

Success events:

- `{ event: "auth.session_revoked", actorUserId, isCurrent, ok: true, msg: "auth.session_revoked" }`
- `{ event: "auth.sessions_revoked_others", actorUserId, revokedCount, ok: true, msg: "auth.sessions_revoked_others" }`

Failure events (mirror 0011's `auth.password_change_failed`):

- `{ event: "auth.session_revoke_failed", actorUserId, reason: "not_found" | "invalid_input", ok: false, msg: "auth.session_revoke_failed" }`
- `{ event: "auth.sessions_revoke_others_failed", actorUserId, reason: <coarse>, ok: false, msg: "auth.sessions_revoke_others_failed" }`

Log payloads MUST NOT include `sessionId`, `userAgent`, or `ipAddress`
in any form. `actorUserId` may be logged for user-scoped auth events;
never log user email or session identifiers.

## File Handling, If Relevant

Not applicable.

## Token/Code Handling, If Relevant

Refresh tokens are already hashed at rest
(`auth_sessions.refresh_token_hash`); this spec does not expose them.
The `AuthSessionInfo` GraphQL type explicitly omits `refreshTokenHash`.

## Validation Rules

- `myActiveSessions`: no input; `requireAuth(ctx)` is the only guard.
- `revokeAllOtherSessions`: no input; `requireAuth(ctx)` is the only
  guard.
- `revokeSession(sessionId)`: `sessionId` must be a valid UUID. Malformed
  values return `INVALID_INPUT` with `path: ["sessionId"]`. Missing,
  foreign, expired, and already-revoked sessions all return `NOT_FOUND`.

## State Transitions

`auth_sessions`:

- Existing transitions apply. `revoked_at` is set by `logout`,
  `revokeSession`, `revokeAllOtherSessions`, and the upstream
  password-reset / password-change flows in 0011.

## UI Notes

### Account dialog integration

- The Active sessions card replaces the Sessions placeholder in the
  global account dialog opened with `?account=sessions`. Two precise
  edits make this work:
  - `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
    routes `active === "sessions"` to a new `<SessionsTab />`
    component before the `TabComingSoon` fallback.
  - `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
    removes `"sessions"` from the `PLACEHOLDER_TABS` array so the
    "Coming soon" badge no longer renders next to the tab label.
- No `/account/security` or `/account/*` route is introduced.
- `<SessionsTab />` mirrors `<PasswordTab />`: a
  `<section aria-labelledby="account-sessions-heading">` shell with the
  same header/subtitle classes, `px-7 py-6` padding, and the existing
  `account.tabs.sessions.subtitle` subtitle.

### Active sessions card

- Header `account.sessions.title` ("Active sessions") rendered above the
  list.
- Row layout per session, top-down:
  - Device label derived from `userAgent` via the dashboard helper
    `parseUserAgent`. When unparseable or null, fall back to the string
    keyed by `account.sessions.unknownDevice` ("Unknown device").
  - Subtext: `{ipAddress ?? account.sessions.unknownLocation} ·
    {formatSessionRelative(createdAt)}`. The current row's subtext
    reads `account.sessions.activeNow` ("Active now") instead of the
    relative-time string.
  - Right side, current row: badge with text
    `account.sessions.thisDevice` ("Current") and
    `aria-label={t("account.sessions.thisDeviceA11y")}` ("This is your
    current device"). No inline button.
  - Right side, non-current row: outline button labelled
    `account.sessions.revoke` ("Revoke"). Clicking fires
    `revokeSession({ sessionId })`; on success the dashboard
    re-executes `myActiveSessions` with `requestPolicy: "network-only"`
    and shows a success toast keyed by
    `account.sessions.revokeSuccess` ("Signed out of that device.").
  - Failure paths show a destructive toast keyed by
    `account.sessions.revokeError` ("We couldn't sign out of that
    device. Try again.").
- Footer: secondary outline button labelled
  `account.sessions.revokeAllOthers` ("Sign out of all other devices").
  Calls `revokeAllOtherSessions` after a neutral confirm dialog
  (`account.sessions.confirm.signOutAllOthers.{title,body}`). On success
  the dashboard re-executes `myActiveSessions` network-only and shows a
  success toast keyed by `account.sessions.revokeAllOthersSuccess`
  ("Signed out of all other devices.").
- List semantics: render as `<ul role="list">` with `aria-describedby`
  pointing at the active-sessions count text.
- Mobile: list rows stack vertically. The footer button is
  `w-full sm:w-auto`. Subtext wraps to two lines on narrow screens; it
  does not truncate.

### Loading, empty, error

- **Loading**: skeleton rows for each session card via
  `packages/ui/src/components/ui/skeleton.tsx`.
- **Error**: page-level `AlertMessage` (`tone="error"`) with retry
  (`account.sessions.errors.loadFailed` plus a refresh action) when
  `myActiveSessions` fails. Mutation errors render as destructive
  toasts via Sonner.
- **Empty**: not rendered in the normal case; the resolver guarantees
  the caller's current session is always present. If the array is empty
  for any reason, render a single `AlertMessage` with the same refresh
  action.

### Keyboard, focus, accessibility

- The Dialog's existing focus trap and Escape-to-close come from
  `@base-ui/react/dialog` via the `@runsheet/ui` Dialog wrapper.
- The confirm dialog for "Sign out of all other devices" mirrors the
  pattern in
  `apps/dashboard/src/modules/account/components/remove-avatar-confirm-dialog.tsx`
  (neutral confirm, no destructive variant).
- After a successful single revoke, move focus to the next remaining
  Revoke button, or to the "Sign out of all other devices" footer button
  if no non-current rows remain. Toasts use `role="status"` /
  `role="alert"` via Sonner.

### Post-revoke client behavior

- `revokeSession` and `revokeAllOtherSessions` hooks invoke
  `MyActiveSessionsQuery` with `requestPolicy: "network-only"` on
  success.
- Other open tabs continue to rely on urql's `authExchange` to detect
  the next 401 and route to `/login`.

### i18n

New keys under the existing `account.*` namespace:

| Key | Copy (en) |
|---|---|
| `account.sessions.title` | "Active sessions" |
| `account.sessions.helper` | "Sign out of any device you don't recognize." |
| `account.sessions.activeCount` | "{count, plural, one {# active session} other {# active sessions}}" |
| `account.sessions.thisDevice` | "Current" |
| `account.sessions.thisDeviceA11y` | "This is your current device" |
| `account.sessions.activeNow` | "Active now" |
| `account.sessions.unknownDevice` | "Unknown device" |
| `account.sessions.unknownLocation` | "Unknown location" |
| `account.sessions.revoke` | "Revoke" |
| `account.sessions.revokeSuccess` | "Signed out of that device." |
| `account.sessions.revokeError` | "We couldn't sign out of that device. Try again." |
| `account.sessions.revokeAllOthers` | "Sign out of all other devices" |
| `account.sessions.revokeAllOthersSuccess` | "Signed out of all other devices." |
| `account.sessions.revokeAllOthersError` | "We couldn't sign out of other devices. Try again." |
| `account.sessions.confirm.signOutAllOthers.title` | "Sign out of all other devices?" |
| `account.sessions.confirm.signOutAllOthers.body` | "This signs out every device except this one." |
| `account.sessions.errors.loadFailed` | "We couldn't load your active sessions." |
| `account.sessions.errors.retry` | "Try again" |

`account.tabs.sessions.subtitle` already exists and is reused as the
Sessions tab subtitle.

The previously specified
`account.sessions.confirm.signOutOfThisDevice.{title,body}` keys are
not added because the current row has no inline button.

## Test Plan

### Backend integration (`apps/api/src/modules/auth/`)

- `myActiveSessions` returns only the caller's active, unexpired
  sessions, excludes revoked/expired/other-user rows, orders by
  `createdAt DESC, id DESC`, caps at 25 rows, marks only the current row
  with `isCurrent`, and never exposes refresh tokens or hashes.
- `myActiveSessions`, `revokeSession`, and `revokeAllOtherSessions`
  return `UNAUTHENTICATED` for anonymous callers.
- `revokeSession` revokes a caller-owned non-current session and returns
  `{ success: true, signedOutCurrent: false }`.
- `revokeSession` returns `NOT_FOUND` for missing, foreign,
  already-revoked, and expired sessions.
- `revokeSession` returns `INVALID_INPUT` with `path: ["sessionId"]` for
  malformed UUIDs.
- `revokeSession` on the current session returns
  `signedOutCurrent: true`, clears both `rs_access` and `rs_refresh`
  cookies via the existing helpers, and causes a follow-up GraphQL call
  to fail auth.
- `revokeAllOtherSessions` revokes every active non-current session,
  excludes already-revoked/expired/foreign rows from the count, returns
  `0` when only the current session exists, and preserves the current
  session.
- `issueSession` records `userAgent` and `ipAddress` from login/register
  requests; `/auth/refresh` rotation preserves the existing metadata.
- Structured log tests assert success/failure payload key sets and
  confirm no `sessionId`, `userAgent`, or `ipAddress` is logged.

### Repository integration

- `listActiveByUser` filters revoked, expired, and foreign rows; orders
  by `createdAt DESC, id DESC`; and caps at 25.
- `revokeByIdForUser` is ownership-scoped, returns `null` for foreign or
  already-revoked rows, and stamps `revokedAt` / `updatedAt` with the
  supplied `now` on success.
- Existing `revokeAllForUserExceptSession` smoke coverage confirms it
  preserves the named session and skips already-revoked/foreign rows
  unless equivalent coverage already exists.

### Backend unit

- `toAuthSessionInfo` returns exactly `id`, `userAgent`, `ipAddress`,
  `isCurrent`, `createdAt`, and `expiresAt`, and sets `isCurrent` from
  the current session id.

### Dashboard pure-helper unit

- `parseUserAgent` labels common Chrome/Safari/Firefox/Edge user agents
  across Windows/macOS/iOS/Android/Linux and falls back to
  "Unknown device" for empty, null, or unparseable input.
- `formatSessionRow` composes raw IP or "Unknown location" plus
  relative time, and uses "Active now" for the current row.
- The session error mapper covers `NOT_FOUND`, `UNAUTHENTICATED`,
  `INVALID_INPUT`, unknown, and null error codes.

### Manual preview checklist

- Sign in from two browsers; both sessions appear with the current
  browser marked "Current", raw IPs visible, and UA labels present.
- Revoke the non-current session; it disappears after the network-only
  refetch and the other browser fails on the next refresh and routes to
  `/login`.
- Revoke all other sessions with a third browser open; only the current
  row remains.
- After `changePassword` with `signOutOtherSessions` true and false, the
  active sessions list contains only the current row.
- After `resetPassword` in a separate tab, the original tab's next
  session query returns 401 and routes to `/login`.
- Mobile rows stack, footer button is full width, keyboard focus order
  follows the row order, Escape dismisses the confirm dialog, and the
  current badge has accessible text.

### Acceptance Criteria

1. `myActiveSessions` returns the caller's active, unexpired sessions
   ordered newest-first, capped at 25 rows, with `isCurrent` set on the
   row that matches `ctx.session.id`, and never exposes
   `refreshTokenHash`, `revokedAt`, `userId`, or `updatedAt`.
2. `revokeSession` is atomic (single conditional UPDATE) and revokes
   one of the caller's sessions. Returns
   `{ success: true, signedOutCurrent }`; the revoked row is not echoed.
   The current session is allowed; when `sessionId === ctx.session.id`
   the resolver also calls `clearAccessCookie(reply)` plus
   `clearRefreshCookie(reply)` and sets `signedOutCurrent = true`. The
   dashboard never reaches this path from the Sessions tab UI (no inline
   current-row button); the capability remains for backend symmetry.
3. `revokeAllOtherSessions` revokes every non-current session for the
   caller and returns the count.
4. Cross-user isolation is enforced. A caller cannot list or revoke
   another user's sessions. Missing, foreign, expired, and
   already-revoked sessions all return `NOT_FOUND` from
   `revokeSession` (no enumeration oracle).
5. The account dialog Sessions tab renders the Active sessions card with
   the documented per-row UI: device label, IP, relative-time subtext
   (or "Active now" for the current row), "Current" pill on the current
   row, "Revoke" button on every other row, and a footer "Sign out of
   all other devices" button with a neutral confirm dialog. The current
   row has no inline button.
6. IP address values are returned in full when present and are rendered
   raw in the UI. `city` and `country` are returned as captured from
   Cloudflare headers and rendered as a `City, CC` (or `CC`) prefix on
   the row's meta line when present; absent values omit the segment.
7. No new permission catalog entries are introduced.
8. No `activity_log` rows are written. Structured-log payloads contain
   only `event`, `actorUserId`, `ok`, `msg`, and one of `isCurrent`,
   `revokedCount`, or `reason`. They never contain `sessionId`,
   `userAgent`, or `ipAddress`.
9. New copy is localized under `account.sessions.*` in
   `@runsheet/i18n`. `account.sessions.confirm.signOutOfThisDevice.*`
   keys are not introduced.
10. The existing `revokeAllForUserExceptSession` repo method is consumed
    unchanged. `changePassword` continues to call it unconditionally
    (the optional `signOutOtherSessions` flag does not gate the call);
    this spec adds nothing on the password side.
11. `issueSession` captures
    `userAgent = request.headers["user-agent"] ?? null`,
    `ipAddress = request.ip ?? null`,
    `city = readHeader(request.headers["cf-ipcity"])`, and
    `country = readHeader(request.headers["cf-ipcountry"])` on the
    inserted row, via the two callers `login` and `register`. The
    refresh path is unchanged; UA, IP, city, and country are preserved
    by construction across `/auth/refresh` rotations. Sessions created
    before this spec render as "Unknown device" with no IP or location
    until the user signs in again.
15. The session mapper writes an explicit object literal naming exactly
    `id`, `userAgent`, `ipAddress`, `city`, `country`, `isCurrent`,
    `createdAt`, and `expiresAt`. Spread syntax is forbidden so
    `refreshTokenHash`, `userId`, `revokedAt`, and `updatedAt` cannot
    leak through schema drift.
12. `myActiveSessions`, `revokeSession`, and
    `revokeAllOtherSessions` return `UNAUTHENTICATED` when called
    without a valid session.
13. `revokeSession` returns `INVALID_INPUT` (`path: ["sessionId"]`) when
    the argument is not a UUID.
14. Rate-limit decision is recorded in code: either `RevokeSession` and
    `RevokeAllOtherSessions` are added to the existing auth bucket (only
    if that bucket covers authenticated mutations), a new authenticated
    bucket is added at approximately 30/min/IP, or rate limiting is
    intentionally skipped for MVP. The choice is confirmed against the
    existing bucket configuration.

## Open Questions

- **Re-authentication for bulk revoke.** Should
  `revokeAllOtherSessions` require re-entering the password, given the
  high blast radius? Default: no, matching common account-security
  patterns and preserving parity with single-session revoke.
- **Compliance: how long should `auth_sessions` rows survive
  revocation?** The current table keeps them indefinitely. A retention
  policy is a future concern.
- **Hard delete of long-expired sessions.** Operational cleanup job;
  out of scope here.
- **Future: notify other tabs on revocation.** Currently relies on urql
  `authExchange` to detect the next 401.

## Rollout/Migration Notes

- **One Drizzle migration.** Adds two nullable text columns to
  `auth_sessions`: `city`, `country`. Generated via the repo's existing
  Drizzle workflow. No backfill — pre-existing sessions surface without
  a location label until the user signs in again.
- **i18n.** Extend `packages/i18n/src/locales/en/account.ts` with the
  new `account.sessions.*` keys listed in §UI Notes.
- **No feature flag required.**
- **0011 is already shipped.** The repo method
  `revokeAllForUserExceptSession` is in place and unchanged by this
  spec. No migration order required.
- **Existing sessions display as "Unknown device".** Until users sign in
  again, pre-existing rows have null `userAgent` and `ipAddress`. This
  is expected.
- **Rate limiting (conditional).** Open the existing auth rate-limit
  bucket configuration and confirm whether it applies to authenticated
  GraphQL mutations. If it does, add `RevokeSession` and
  `RevokeAllOtherSessions` to it. If it is scoped to unauthenticated
  flows, either add a new authenticated bucket at approximately
  30/min/IP or skip rate limiting for MVP and record the deferral.
- **Verification.** Run `pnpm codegen`, backend integration tests,
  dashboard helper tests, `pnpm codegen:check`, `pnpm typecheck`, and
  `pnpm lint` during feature implementation.

Before event dashboards? **No.** Session management is a quality-of-life
addition to the account hub. It is not required before event dashboards
continue, but it is recommended to ship alongside the password change
flow in 0011 because it provides the "Sign out of other devices"
experience users expect after a credential change.
