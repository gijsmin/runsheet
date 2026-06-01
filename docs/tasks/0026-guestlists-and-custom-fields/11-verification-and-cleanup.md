# 11. Verification and cleanup

## Spec Section

[0026 §Rollout/Migration Notes](../../specs/0026-guestlists-and-custom-fields.md).

## Goal

Final gate sweep before merging: codegen, typecheck, tests, verify.

## Dependencies

- 01–10.

## Scope

- `pnpm codegen` regenerates artifacts; `pnpm codegen:check` clean.
- `pnpm db:check` clean (migration history consistency).
- `pnpm typecheck` clean.
- `pnpm test` (unit) + `pnpm test:integration` (DB-backed) green.
- `pnpm verify` green.
- Verify seeded roles in the dashboard roles UI reflect the new `guestlist.*` keys.
- Confirm no generated files were hand-edited (operating manual §1).
- Confirm no broad `utils.ts` / `helpers.ts` files added.
- Confirm `module.ts` exports only the resolver slice + routes plugin (no `index.ts` next to it).
- Confirm DataLoader files use folder-scoped names (`guestlists.ts`, not `guestlists.loaders.ts`).
- Confirm Event Settings > Guestlists visually and behaviorally matches
  `docs/designs/event-settings-guestlists/` for terminology, hidden technical
  fields, slug editing, footer archive/restore actions, dnd-kit sorting, and
  read-only/limit/feature-gate states.

## Non-scope

- Any new features or refactors.

## Implementation Notes

- This is a final gate, not a polish pass. Surface any drift back as a follow-up task rather than expanding scope here.

## Likely Files / Modules

- Repo-wide verify commands.

## Acceptance Criteria

- All gates green.
- Roles UI shows new keys.
- No drift in generated artifacts.

## Test Expectations

- N/A (verification only).

## Permission / Security Notes

- N/A.

## Activity Logging Notes

- N/A.

## Handoff Notes

- After merge, `0027` (Items) and `0028` (Create Event v13) become unblocked.

## Implementation Status

Validation run on `2026-05-23T18:04:47Z` from
`feat/0026-guestlists-and-custom-fields`, with clean verification from detached
worktree `../runsheet-0026-verify` at commit
`195278654403dbb9c907b5607c6055a1c6027eed`:

- Passed in the clean verification worktree: `pnpm codegen:check`,
  `pnpm db:check`, `pnpm typecheck`, `pnpm test`, `pnpm lint`,
  `pnpm ai:check`, and `pnpm check`.
- Blocked in the original worktree: `pnpm test:integration` due to database
  privileges (`permission denied to create database`) during API integration
  setup.
- Blocked in the clean verification worktree: `pnpm test:integration` due to
  database host resolution (`getaddrinfo EAI_AGAIN postgres16.orb.local`).
- Blocked: `pnpm verify` reaches `pnpm test:integration` and stops on the clean
  worktree database host resolution failure.
- Resolved: `pnpm codegen:check` is clean after committing generated artifacts.
- Resolved in clean worktree: repo-wide `pnpm check` is clean; the earlier
  original-worktree failure was caused by pre-existing local `.claude/worktrees/`
  state.
- Not performed: dashboard roles UI manual confirmation and broader manual QA.
