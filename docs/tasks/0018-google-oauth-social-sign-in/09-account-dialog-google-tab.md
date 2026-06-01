# 09. Account Dialog Google Tab

## Objective

Replace the Google `TabComingSoon` placeholder with real account-linking
UI that reflects the viewer's Google identity and calls
`disconnectGoogleIdentity` safely.

## Dependencies

- Task 06.
- Task 08 for shared Google button/link helper.

## Files Likely Touched

- `apps/dashboard/src/modules/account/components/google-tab.tsx` (new)
- `apps/dashboard/src/modules/account/components/account-tab-panel.tsx`
- `apps/dashboard/src/modules/account/components/account-tab-nav.tsx`
- `apps/dashboard/src/modules/account/api/use-viewer.ts`
- `apps/dashboard/src/modules/account/api/use-disconnect-google-identity.ts`
- `apps/dashboard/src/modules/account/lib/google-disconnect-error-map.ts` (new)
- `apps/dashboard/src/modules/account/lib/google-disconnect-error-map.test.ts`
- `apps/dashboard/src/modules/auth/lib/google-oauth-url.ts`
- `packages/i18n/src/locales/en/account.ts`
- `apps/dashboard/graphql-env.d.ts` (generated)

## Steps

1. Extend viewer/user fragments with `googleIdentity`.
2. Render Google tab:
   - disconnected state with "Connect Google account",
   - connected state with email and linked date,
   - disconnect button with confirmation.
3. Connect button navigates to
   `/auth/oauth/google/start?intent=link`, preserving an account-tab return
   path where supported.
4. Disconnect button calls `disconnectGoogleIdentity`.
5. Map backend errors:
   - `LAST_IDENTITY_PROTECTION`,
   - `LAST_OWNER_NO_PASSWORD`,
   - generic failure.
6. Remove Calendar language from the Google tab subtitle.
7. Keep Notifications as a placeholder.
8. Add i18n under `account.google.*`.
9. Refetch viewer/bootstrap data after successful disconnect so the tab
   updates immediately.

## Tests

- `pnpm codegen`
- `pnpm --filter @runsheet/dashboard test -- google-disconnect-error-map.test.ts`
- `pnpm --filter @runsheet/dashboard check:gql`
- `pnpm --filter @runsheet/dashboard typecheck`

Required helper cases:

- Last-identity error maps to lockout copy.
- Sole-owner/no-password error maps to ownership recovery copy.
- Unknown error maps to generic copy.
- Connected/disconnected tab state helper, if extracted, handles null
  identity correctly.

## Acceptance Criteria

- Google tab is no longer a placeholder.
- Notifications remains a placeholder.
- Connect uses the REST start route.
- Disconnect mutation is used only from authenticated account UI.
- User-facing copy gives a recovery path for refused disconnects.

## Non-Goals

- Current-password challenge UI.
- Google Calendar promises or scopes.
- Rendering raw provider account id.
