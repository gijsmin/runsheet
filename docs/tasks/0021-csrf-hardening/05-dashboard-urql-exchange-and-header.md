# 05. Dashboard bootstrap + `X-CSRF-Token` header

## Goal

Await `GET /auth/csrf` before anonymous mutations and attach
`X-CSRF-Token` on unsafe dashboard requests.

## Dependencies

- Task 03.

## Scope

### Bootstrap sequencing

- Add a bootstrap step that awaits `GET /auth/csrf` before any
  anonymous `POST /graphql`, including login and register.
- Preserve the existing authenticated bootstrap/query flow after that
  CSRF bootstrap completes.

### Header attachment

- Read `rs_csrf` from `document.cookie`.
- Attach `X-CSRF-Token` on unsafe requests that require it.
- Keep query-only reads ungated.

### Retry/report-only integration

- Do not treat report-only warnings as fatal.
- Preserve the existing refresh-on-`UNAUTHENTICATED` auth behavior.

## Non-scope

- Backend middleware (task 03).
- Enforcement-mode behavior.

## Implementation Notes

- The bootstrap wait is load-bearing for anonymous GraphQL flows.
- The dashboard may read `rs_csrf`, but it must still never read
  `rs_access` or `rs_refresh`.

## Likely Files / Modules

- `apps/dashboard/src/lib/csrf/read-csrf-cookie.ts`
- `apps/dashboard/src/lib/csrf/csrf-exchange.ts`
- `apps/dashboard/src/lib/urql-client.ts`
- `apps/dashboard/src/app/App.tsx`

## Acceptance Criteria

- Fresh dashboard load awaits `GET /auth/csrf` before anonymous
  `POST /graphql`.
- Unsafe requests send a matching `X-CSRF-Token` header when the cookie
  exists.
- The existing auth refresh flow still works.

## Test Expectations

- Dashboard tests in task 06 cover bootstrap waiting and header
  behavior.

## Permission / Security Notes

- Only `rs_csrf` becomes JS-readable.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 06 validates the sequencing and header behavior.
