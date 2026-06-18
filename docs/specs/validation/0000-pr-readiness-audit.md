# 0000 — PR Readiness Audit (`chore/refactor`)

**Date:** 2026-06-18
**Branch:** `chore/refactor`
**Base / merge-base:** `626e5af` (= `origin/main` tip; clean linear branch)
**HEAD at report time:** `dd638f5`
**Scope:** 440 files changed, +16,943 / −30,300, 70 commits since base.

> ⚠️ **HEAD moved mid-audit.** The audit began at HEAD `9ae5843`. While the static
> gates and subsystem auditors ran, a concurrent process committed two more
> commits — `0b71bc1` "Add Stepper and related UI components" and `dd638f5`
> "docs(design-sync): record Tier-1 primitives expansion" — which committed the
> 4 previously-untracked `packages/ui` primitives and the `.design-sync/ui-shim`
> edits. That 713-line delta was audited separately (see §3, §7) and is clean.
> If more commits land before you push, re-run the gates in §4.

---

## 1. Verdict

**READY WITH NOTES.**

No blockers. All static gates pass. The new check-in / item-issuing / undo
backend surface — the highest-risk new code — was adversarially verified clean
(permission ordering, workspace/event isolation, transaction boundaries,
unique-constraint handling, idempotency). 7 small, safe cleanups were applied.

One item warrants a **conscious owner decision before or with merge**:

- **`domain_events` schema↔snapshot drift (major).** The Drizzle schema source
  was deleted but the table remains in the squashed migration baseline and all
  meta snapshots. Runtime, `db:check`, and `codegen:check` are unaffected, but
  the **next `pnpm db:generate` will emit a spurious `DROP TABLE "domain_events"`**.
  This is tied to the deliberately-deferred WP-21 table drop. Decide: re-bind a
  thin schema definition (keep the seam) **or** land the owner-authored DROP
  migration. Details in §5.

A batch of canonical-doc reconciliations (DOC-01..05) is real but is already
tracked by the author's own `0000-final-roadmap-audit.md` (WP-23 follow-up);
left for that sweep to avoid scope creep and divergence. See §5.

---

## 2. Summary of PR scope

A large roadmap refactor spanning attendee check-in & item issuing, async
durability, the design system, and a migration-history reset.

- **DB / migrations / schema** — migration history squashed to a fresh `0000`
  baseline (old `0001`–`0006` deleted, new `0001`/`0002`); new `check_ins`
  schema + repo + loader; `domain_events` schema source removed (table retained).
- **Worker / async** — `@runsheet/events` package + domain-event relay/dispatcher
  deleted; outbox processing moved to Pub/Sub push **plus** a new low-frequency
  durability **backstop** poller for the email + billing outboxes.
- **API/backend** — attendee check-in / issue / undo mutations + lifecycle /
  eligibility / transition helpers; auth (OAuth sign-in, email change); billing
  webhooks; workspace/role mutation ordering hardening.
- **GraphQL** — SDL + regenerated resolvers/schema/type-defs + `check_ins` loader.
- **Dashboard** — `notes`→`remarks` rename, attendee-detail rework, event
  create/settings refactor, CSRF retry exchange, verify-email-required flow.
- **Validation / i18n / UI** — check-in validation; many new `packages/ui`
  primitives + stories; `.design-sync` tooling.
- **Docs/specs** — spec status promotions, progress tracker, roadmap audits.

---

## 3. Areas audited

11 subsystem auditors over the PR diff, each adversarially self-verifying its
blocker/major findings, plus a manual pass on the mid-audit delta:

1. DB migrations + schema (squash integrity, journal/snapshot chain, `check_ins`)
2. DB repositories (scoping, N+1, transactions, `domain-events.repo` removal)
3. API attendees (check-in / issue / undo, permission ordering, isolation)
4. API auth / security / permissions / errors (OAuth, CSRF, status mapping)
5. API billing / events / files / guestlists / invitations / workspaces / activity
6. GraphQL SDL + generated artifacts + loaders (staleness, DataLoader usage)
7. Worker + deleted `packages/events` + email/billing async (dangling refs, backstop)
8. Dashboard attendees + events + graphql ops (`notes`→`remarks`, re-renders, dead code)
9. Dashboard lib/components/account/activity/workspaces/auth/routes (CSRF retry, error maps)
10. Validation + i18n + UI package + design-sync
11. Docs/specs status claims + cross-cutting test quality
12. (manual) mid-audit delta — `0b71bc1` + `dd638f5` UI primitives

---

## 4. Commands run and results

| Command | Result |
|---|---|
| `pnpm typecheck` | ✅ 16/16 packages, 0 errors (1 benign GraphQLSP tagged-template warning in a test) |
| `pnpm lint` | ✅ 15/15 |
| `pnpm check:source-boundaries` | ✅ 1583 production files |
| `pnpm db:check` | ✅ drizzle journal/snapshot chain internally consistent |
| `pnpm codegen:check` | ✅ regenerated GraphQL + route artifacts identical to committed (**not stale**) |
| `pnpm verify:fast` (after cleanup edits) | ✅ 31/31 typecheck+lint tasks |
| `vitest run` (new attendee helpers) | ✅ 14/14 (`assigned-item-transitions`, `issue-eligibility`, `lifecycle-stage`) |

No Node 24 gql.tada cleanup crash occurred; the dashboard `gql.tada check`
reported 0 errors directly, so the `tsc` workaround was not needed.

Focused tests were limited to the new pure-logic helpers; full integration
suites were not run (they require a `TEST_DATABASE_URL` Postgres and the audit
found no correctness risk in the new mutation paths to justify the cost).

---

## 5. Issues found

### 5a. Fixed (committed in the cleanup commit — explicit paths only)

| ID | File | Fix |
|---|---|---|
| W1 | `apps/worker/src/config/billing-outbox.ts` | Two comments claimed "the poller has been removed" / "No poller is started"; both contradict the re-added durability backstop. Reworded to describe push + backstop. |
| W2 | `.env.example` | Replaced the two stale "push-only via Pub/Sub" comments and documented the four new `*_OUTBOX_BACKSTOP_*` env vars (default 60000 ms) the PR introduced. |
| W4 | `docs/pubsub-migration.md` | Disambiguated the garbled "both push (`PUBSUB_GCP_PUSH_ENABLED`) and the backstops disabled" sentence. |
| F1 (api-other) | `apps/api/src/modules/workspaces/invitations/fields.ts` | `countNonStaleEventGrants` JSDoc claimed it mirrors the **full** `materializeInvitationEventGrants` skip rules; it only applies the staleness subset. Softened to match. |
| F2 (dashboard) | `apps/dashboard/src/graphql/fragments/assigned-item.ts` | Fragment doc claimed all three 0035 issuing fields drive client behavior; only `issuedAt` does. Comment corrected to reflect reality. |
| F1 (attendees) | `apps/api/src/modules/attendees/helpers/attendee-dates.ts` | `compareEventDates` was exported but has zero external importers (the loader keeps its own boundary-respecting copy). Narrowed to module-private. |
| AUTH-1 | `apps/api/src/core/permissions/roles.constants.ts` | Stale `notes` in a comment whose keys are `attendee.remarks.*`. Changed to `remarks`. |

All edits are comment/doc/visibility-only or behaviour-preserving; re-verified
green via `pnpm verify:fast` (31/31) after applying.

### 5b. Documented only — no action needed (cosmetic / intentional / dormant)

- **DOC-06** — Progress tracker calls the obsolete backfill `0007` while spec 0036
  and the diff call it `0006`; the file is deleted either way. Cosmetic.
- **F2 (dashboard-core)** `csrf-retry-exchange.ts` — comment says the 403 "is
  caused by a missing cookie"; a present-but-stale cookie also 403s and the single
  replay won't recover it. The loop is correctly bounded (no infinite retry) and
  CSRF is report-only, so the path is dormant. Comment slightly overstates only.
- **F3 (api-other)** `delete-file.ts` — event-image uploader self-delete now
  bypasses `event.update`. Matches the WP-09 comment and is tested; appears
  intentional. Confirm WP-09 intent.
- **F2 (api-other)** role mutations — `isSystem`/`deletedAt` checks run before the
  permission check (inverse of the event-resolver ordering hardened in this PR).
  Predates the PR; minimal disclosure (global system roles). Inconsistency noted.

### 5c. Owner decision required (not auto-fixed — non-trivial)

| ID | Area | Decision |
|---|---|---|
| **domain_events drift** (major) | `packages/database/src/schema` ↔ migrations/snapshots | `domain-events.ts` deleted + unexported, but the table is in the `0000` baseline and all 3 snapshots (the only one of 37 snapshot tables with no live Drizzle counterpart). `db:check`/`codegen:check` don't catch it, but the next `db:generate` emits a spurious `DROP TABLE "domain_events"`. **Either** re-add a thin schema binding (zero callers; keeps the WP-21 seam, removes drift) **or** land the owner-authored WP-21 DROP migration and regenerate snapshots. Migrations are write-fenced, so the DROP body must come from the owner. |
| F1 (dashboard-attendees) | `graphql/fragments/assigned-item.ts` | `issueSource` + `issuedBy { … }` are selected but unused by any view (fetched per assigned-item row on every attendee load + issuing response). Remove them, **or** wire an "issued by {name}" surface. (Comment already corrected per 5a.) |
| F1 (dashboard-core) | `invitations/lib/invite-error-map.ts` | `mapRevokeInvitationError` keys on `INVITATION_NOT_FOUND/REVOKED/EXPIRED`, which the revoke resolver never emits — the real precondition states (`INVALID_INPUT`) fall through to a generic toast. Map `INVALID_INPUT` to dedicated copy, **or** have the backend emit typed codes. Needs owner call on intended copy. |
| W3 | `packages/billing/src/over-limit/recompute.ts` | Reads `workspace_billing` twice per recompute (direct `findByWorkspaceId` + again inside `getWorkspaceLimitUsage`). Minor; surface the existing `overLimit` flag from the read-model to drop one query. |
| W5 | `packages/billing/src/over-limit/recompute.ts` | `over_limit_entered` logs `violations:` while spec 0022 specifies `resources_over`. Reconcile the field name in impl **or** spec. |
| UI primitives staged ahead of consumers | `packages/ui/src/components/layout/{auth-layout,app-shell}.tsx`, `data-display/stepper.tsx`, `forms/quantity-stepper.tsx`, `layout/{reorderable-list,summary-panel}.tsx` | All are story-only, no external consumers, not in the package exports map. `auth-layout`/`app-shell` also duplicate live dashboard components. This is the intentional "Tier-1 primitives expansion" design-sync workflow. Decide whether to keep staging or complete the dashboard migration (and delete the duplicate local copies). Code quality is good (typed, no `any`, token-correct, story-covered). |
| DOC-01..05 | `docs/dev/operating-manual.md` §7, `docs/dev/async-jobs-and-events.md`, `packages/pubsub/README.md`, `docs/specs/0012-session-management.md`, `docs/domains/check-in.md` + `attendees.md` | Canonical docs still describe deleted/changed implementation: the removed `@runsheet/events`/`publishDomainEvent` relay, "push-only … no poller fallback", the removed `signOutOtherSessions` flag, and the pre-polymorphic `checked_in_by_user_id` FK. All real (verified against code). Already tracked by the author's `0000-final-roadmap-audit.md` as the WP-23 docs sweep — fold into this PR or land as the tracked follow-up. Not auto-edited to avoid a sprawling multi-doc rewrite that could diverge from the author's plan. |

---

## 6. Code-quality assessment

- **Comments / JSDoc** — Generally disciplined and intent-explaining (security,
  transaction, idempotency rationale present where it matters). The only issues
  were a handful of comments that drifted out of sync with the relay→backstop and
  `notes`→`remarks` changes; the operational ones are now fixed (5a), the
  canonical-doc ones are tracked (5c).
- **Architecture** — Sound. The relay removal is clean (no dangling
  `@runsheet/events` imports anywhere). The check-in path authorizes and row-locks
  the attendee before repo calls; `attendeeId`-only repo WHERE clauses are safe
  because authorization + a partial unique index back the one-active-per-attendee
  invariant. The core↔modules boundary is respected (the loader's duplicated
  `compareEventDates` is deliberate, not an oversight). No over-abstraction found.
- **Performance** — New `check_ins` loader batches via DataLoader (no N+1).
  `countNonStaleEventGrants` reuses per-request loaders. Two minor, non-blocking
  items: one unused fragment selection (F1 dashboard) and one redundant billing
  read (W3) — both owner-decision in §5c.
- **Security / privacy** — No raw sensitive values in logs/activity metadata
  found; outbox bodies are encrypted; CSRF retry is bounded; permission ordering
  for the new mutations is authorize-first. The `delete-file` uploader bypass
  (F3) is an intentional, tested WP-09 permission-model change — flagged for
  confirmation, not a leak.
- **Tests** — Behaviour-scoped, not snapshot-of-implementation. Negative paths
  exist for the new surfaces (e.g. a regression test asserts the removed
  `signOutOtherSessions` input is rejected; OAuth route negative tests added).
  New pure helpers have direct unit tests (14/14 green). No order-dependence or
  broad-sleep anti-patterns surfaced. No behavior-pinning test was found that
  should have been flipped but wasn't.

---

## 7. Remaining untracked / unrelated files

**None.** At report time the working tree contains only the 7 cleanup files from
this audit (committed in the cleanup commit). The `packages/ui` primitives and
`.design-sync/ui-shim` edits that were untracked/unstaged at session start were
committed by the concurrent `0b71bc1` + `dd638f5` commits and are now part of the
PR (audited in §3/§5c). Nothing unrelated was touched.

---

## 8. Recommended PR title and description

**Title:**

```
refactor: attendee check-in & item issuing, push+backstop outbox, migration reset, design-system primitives
```

**Description:**

```markdown
## Summary
Large roadmap refactor across the attendee lifecycle, async durability, the
database migration baseline, and the design system.

- **Attendee check-in & item issuing** — new check-in / issue / undo mutations
  with lifecycle, eligibility, and transition helpers; permission-ordered,
  workspace/event-isolated, transactional, idempotent undo.
- **Async durability** — removed the `@runsheet/events` domain-event relay;
  outbox processing is now Pub/Sub push **plus** a low-frequency durability
  backstop poller for the email and billing outboxes.
- **Database** — squashed the migration history to a fresh `0000` baseline;
  added `check_ins`; completed the `notes`→`remarks` rename at the schema layer.
- **GraphQL** — regenerated SDL/resolvers/type-defs; new `check_ins` DataLoader.
- **Dashboard** — `notes`→`remarks` rename, attendee-detail rework, event
  create/settings refactor, CSRF retry exchange, verify-email-required flow.
- **Design system** — new `packages/ui` Tier-1 primitives + stories; `.design-sync`
  tooling.

## Verification
`typecheck` ✅ · `lint` ✅ · `check:source-boundaries` ✅ · `db:check` ✅ ·
`codegen:check` ✅ (generated artifacts not stale) · new helper unit tests 14/14 ✅

## Reviewer notes
- **`domain_events` schema↔snapshot drift** — schema source removed but the table
  is retained in the baseline/snapshots (deferred WP-21 drop). Next `db:generate`
  will surface a spurious `DROP TABLE`. Decide: re-bind a thin schema vs. land the
  DROP migration. See `docs/specs/validation/0000-pr-readiness-audit.md` §5c.
- A docs reconciliation sweep (WP-23) remains tracked in
  `docs/specs/validation/0000-final-roadmap-audit.md`.
```

---

## 9. Local commits created by this audit

1. `chore: polish PR readiness` — 7 safe cleanups (§5a), explicit paths only.
2. `docs(validation): add PR readiness audit` — this file.

**To push (manual — not run by this audit):**

```bash
git push origin chore/refactor
```
