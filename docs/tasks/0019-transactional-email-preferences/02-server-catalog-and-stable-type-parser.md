# 02. Server Catalog And Stable Type Parser

## Objective

Create the authoritative server-side email preference catalog and stable
email type parser.

## Dependencies

- Task 00.

## Files Likely Touched

- `apps/api/src/modules/email/preferences/catalog.ts` (new)
- `apps/api/src/modules/email/preferences/email-type.ts` (new)
- `apps/api/src/modules/email/preferences/catalog.test.ts` (new)
- `apps/api/src/modules/email/preferences/email-type.test.ts` (new)
- `apps/api/src/modules/email/module.ts`
- `packages/email/src/template-key.ts` only if the parser is deliberately
  shared from the email package.

## Steps

1. Add a stable email type derivation helper that strips only a final
   `.v<number>` suffix.
2. Preserve all preceding dotted segments.
3. Reject malformed keys without a valid final version suffix.
4. Add active catalog entries only for currently registered template
   families:
   - `system.workspace_invitation`
   - `system.workspace_ready`
   - `system.workspace_deactivated`
   - `system.forgot_password`
   - `system.password_changed`
   - `system.email_verification`
5. Classify `system.workspace_invitation`,
   `system.forgot_password`, `system.password_changed`, and
   `system.email_verification` as mandatory.
6. Classify `system.workspace_ready` and
   `system.workspace_deactivated` as configurable.
7. Include category and i18n key identifiers without hardcoding UI copy.
8. Add helpers for:
   - lookup by email type,
   - lookup by template key,
   - active catalog list,
   - mandatory/configurable checks.
9. Add a test that every registered `system.*` template family has a
   catalog entry.
10. Do not add future billing or account email-change entries until their
   template families exist in the registry. 0020
   currently proposes future billing keys under `system.billing.*.v1`,
   which are intentionally documentation-only until registered.

## Tests

Run:

- `pnpm --filter @runsheet/api test -- email-type`
- `pnpm --filter @runsheet/api test -- catalog`

Required cases:

- `system.workspace_deactivated.v1` derives
  `system.workspace_deactivated`.
- `system.billing.payment_failed.v1` derives
  `system.billing.payment_failed`.
- `system.foo.bar.v12` derives `system.foo.bar`.
- Keys without final `.v<number>` are rejected.
- Registered `system.*` template families are cataloged.

## Acceptance Criteria

- No parser uses naive dot splitting.
- Catalog is server-authoritative.
- GraphQL and enqueue tasks can reuse the same lookup helpers.
- Future-only template families do not appear in the active catalog.

## Non-Goals

- Database schema.
- GraphQL resolvers.
- Enqueue checks.
- Adding new email templates.
