# 01. Docs amendments

## Goal

Amend `docs/specs/0009-user-account-and-profile.md` Open Questions
with a forward reference to 0023. Update the users domain doc with
a high-level email-change flow note.

## Dependencies

- 0023 spec approved + 0017 shipped.

## Scope

- **`docs/specs/0009-user-account-and-profile.md`**: in §Open
  Questions, update the "Email-change flow" bullet to indicate
  the spec now exists with a link.
- **`docs/domains/users-roles-and-permissions.md`**: in the User
  Record section, note that the account email may be changed
  through the flow defined in 0023; cross-reference.
- **`docs/dev/auth.md`** (optional): note that email-change
  triggers a full session revocation (matches password-reset
  behavior from 0011).

## Non-scope

- Code changes.

## Implementation Notes

- Keep amendments minimal.

## Likely Files / Modules

- `docs/specs/0009-user-account-and-profile.md`
- `docs/domains/users-roles-and-permissions.md`
- `docs/dev/auth.md` (optional)

## Acceptance Criteria

- 0009 Open Questions points at 0023.
- users domain doc references the change flow.
- No code changes.

## Test Expectations

- N/A.

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- Task 02 implements the schema.
