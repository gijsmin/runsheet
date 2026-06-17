# Validation: 0034 - Attendee Notes/Remarks Redesign and Member Title

Source spec: `./docs/specs/0034-attendee-notes-remarks-redesign-and-member-title.md` (declared status: in progress)
Task dir: **none** (validated spec ↔ code directly)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `attendee-activity.integration.test.ts`, `workspaces/members/resolvers.integration.test.ts`.

The Notes→Remarks rename + member-title feature is functionally in place end-to-end (table `attendee_remarks`, `attendee.remarks.*` keys, remark CRUD mutations + activity, `workspace_memberships.title` + `createdByTitle`). Two real items: the spec's same-day **"Today · HH:mm" remark timestamp never renders** (the spec-named formatter is dead code; the UI uses `shortDateTime` — DIFF-3/CQ-1), and there is **residual `note` naming** scattered through the renamed feature (the exact orphan-naming the spec flagged as critical). The spec itself is internally contradictory about the visible label.

## Scope reviewed

migration `0004_rename_attendee_notes_to_remarks.sql`; `packages/database/src/schema/attendee-remarks.ts` + `workspace-memberships.ts` (title) + `repositories/attendee-remarks.repo.ts`; `apps/api/src/modules/attendees/{mutations/{create,update,delete}-attendee-remark.ts, activity.ts, fields.ts, helpers/references.ts}`; `workspaces/mutations/update-workspace-member.ts`; `attendee.schema.graphql` (`createdByTitle`); dashboard `modules/attendees/components/attendee-detail-page/{attendee-detail-view-model,attendee-detail-page,attendee-detail-actions}.ts(x)`, `attendee-remarks-tab.tsx`, `lib/attendee-remark-timestamp.ts`, `graphql/fragments/attendee-remark.ts`; `lib/permissions.ts`; `i18n/{attendees,members}.ts`; tests above. *(Note: working-tree changes to `attendee-detail-header.tsx` + its story were reviewed in their on-disk state.)*

## Spec/task implementation matrix

17 Implemented, 2 Different. Highlights:

| Item | Status | Evidence |
|---|---|---|
| `attendee_notes`→`attendee_remarks` rename (table/keys/mutations/activity/type) | Implemented | migration `0004`; `attendee-remarks.ts`; `attendee.remarks.*` |
| Remark CRUD + activity (`remark_added`/`remark_updated`) | Implemented | `create/update/delete-attendee-remark.ts`; `activity.ts:161-180` |
| `workspace_memberships.title` + `createdByTitle` on remarks | Implemented | `workspace-memberships.ts`; `fields.ts:133-138,213-221` |
| Member title set on invite/updateWorkspaceMember | Implemented | `update-workspace-member.ts:17-24` |
| Remark body never enters activity metadata (redaction) | Implemented | `activity.ts:161-180`; test `:167-172` |
| `createdByTitle` gated by `attendee.remarks.view`; workspace-scoped membership load | Implemented | `fields.ts:133-138,213-221` |
| Same-day "Today · HH:mm" remark timestamp | **Different** | UI uses `shortDateTime` (never "Today"); `formatRemarkTimestamp` is never imported (DIFF-3/CQ-1) |
| Visible label "Notes" (per spec UI Notes) | **Different** | code shows "Remarks" everywhere (spec self-contradicts; domain doc says Remarks is canonical) (DIFF-2) |

## Implementation vs spec differences

- **DIFF-3 (*verified*, implementation likely wrong) — Same-day "Today · HH:mm" timestamp never renders.** The remark card uses `shortDateTime` (`attendee-detail-view-model.ts:335` → "Jun 13 · 16:47"); the spec-named `formatRemarkTimestamp` (`attendee-remark-timestamp.ts:25`) is unit-tested but imported by no component. **Per the owner directive this is a real unmet UI requirement.** **Rec:** wire `formatRemarkTimestamp` into `mapNotes` — but **first add a `timeZone` parameter** (it currently formats in local time, while `shortDateTime` uses the event timezone) + a localized today label, to avoid a timezone bug. This also removes the dead code (CQ-1). Small change.
- **DIFF-2 — Visible label is "Remarks", not "Notes".** The spec's own header note + `docs/domains/attendees.md:256-260` make "remark(s)" canonical and say "Notes is no longer a visible product label", but the spec's "UI Notes" section still says the visible label is "Notes". **Spec is internally contradictory; code + domain doc win.** Delete the stale UI-label guidance.
- **DIFF-1 — Cross-workspace `updateWorkspaceMember` target → NOT_FOUND** (spec said FORBIDDEN). *Spec outdated* — NOT_FOUND avoids leaking membership existence and matches the repo-wide pattern; tested.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-1 (dead-code) — `formatRemarkTimestamp` is dead code that diverges from the rendered timestamp.** The spec-named formatter is exported + unit-tested but never imported; the card uses `shortDateTime`, so the spec's "Today · HH:mm" behavior never ships and the unit test exercises code nobody runs. `attendee-remark-timestamp.ts:25`; `attendee-detail-view-model.ts:335`. **Rec:** wire it in (with a `timeZone` arg, per DIFF-3) — preferred, satisfies DIFF-3 — or delete the function + test. Small change.

### Low
- **CQ-2 (naming) — Stale `note` naming across the renamed feature** (the orphan-naming the spec called critical): dashboard `ATTENDEE_NOTES_VIEW/MANAGE` constants (`permissions.ts:41-42`), activity metadata key `note_id` (`activity.ts:169,179`), `ResolvedAttendeeRemark.note` + "Attendee note not found" (`references.ts:21-49`), fragment comment "Notes tab", `members.ts:121` "internal attendee notes", `roles.constants.ts:75` comment. **Rec:** rename constants → `ATTENDEE_REMARKS_*`, metadata key `note_id`→`remark_id` (JSON, no migration — confirm no consumer reads `note_id`), `ResolvedAttendeeRemark.note`→`remark` + the NOT_FOUND copy, and fix comments/i18n. Small change.
- **CQ-3 (naming) — Dashboard view-model retains full `notes` vocabulary** (`Note` type, `mapNotes`, `data.notes`, `AttendeeDetailNotesEditing`, `onAddNote`, tab id `notes`, URL segment). The spec UI Notes say "code identifiers already use notes/attendeeNotes" (intentional), but it's inconsistent with the backend + visible "Remarks". **Rec:** rename for end-to-end consistency **or** re-affirm the keep-`notes`-identifiers decision in the spec + a code comment. Medium refactor (optional).
- **CQ-4 (readability) — Repo/resolver JSDoc still calls remarks "note"** (`attendee-remarks.repo.ts:22-93`; remark mutation resolvers cite "spec 0029" not 0034). **Rec:** sweep doc comments to "remark". Small change.
- **CQ-5 (dead-code) — Orphaned i18n doc comments** left after the recent key-removal commit (`attendees.ts:228,242-243` — comments with no following key). **Rec:** delete. Small change.

## Test coverage findings

- **Existing:** `attendee-activity.integration.test.ts` (remark body not in metadata); `members/resolvers.integration.test.ts` (cross-workspace NOT_FOUND); `attendee-remark-timestamp.test.ts` (but tests the dead formatter — CQ-1).
- **Missing:** assertion that `createdByTitle` is null when the author is no longer an active member (schema doc claims null); `updateWorkspaceMember` on a removed/inactive membership → NOT_FOUND.
- **Weak:** the timestamp formatter test is green but non-representative (CQ-1); the "ReadOnly" remarks story is only implicit.

## Dead code and duplication

- Dead: `formatRemarkTimestamp` (CQ-1); orphaned i18n comments (CQ-5).

## Readability, comments, and JSDoc

- `permissions.ts:41-42`, `activity.ts:169,179`, `references.ts:21-49`, `attendee-remarks.repo.ts:22-93`, fragment `attendee-remark.ts:4`, `members.ts:121`, `roles.constants.ts:75` — sweep `note`→`remark` (CQ-2/CQ-4).

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-1 (authorization):** `updateWorkspaceMember` derives the workspace from the loaded membership (not a client hint); enforces `workspace.members.update`; outsiders → NOT_FOUND.
- **SEC-2 (workspace-isolation):** remark mutations resolve note→attendee→event→workspace server-side + re-check denormalized ids (mismatch → INTERNAL; missing/soft-deleted → NOT_FOUND).
- **SEC-3 (validation):** remark body never enters activity metadata (only the id); verified.
- **SEC-4 (external-access):** `createdByTitle` inherits the `attendee.remarks.view` gate + workspace-scoped membership lookup → no cross-workspace/unauthorized title leak.

## Recommended action plan

1. **Must fix (do now):** **DIFF-3 / CQ-1** — render the spec's same-day "Today · HH:mm" remark timestamp by wiring `formatRemarkTimestamp` into `mapNotes` (add a `timeZone` arg first to match the event-tz behavior + a localized today label). Removes the dead code and satisfies the UI requirement.
2. **Should fix soon:** **CQ-2 + CQ-4 + CQ-5** — sweep the residual `note` naming the spec flagged as critical (dashboard permission constants, `note_id` metadata key, `ResolvedAttendeeRemark.note`, doc comments, orphaned i18n comments).
3. **Nice to have:** CQ-3 (rename the dashboard view-model `notes` vocabulary or re-affirm the decision); add the `createdByTitle`-null + removed-membership-NOT_FOUND tests.
4. **Spec/documentation updates:** DIFF-2 (delete the stale "Notes" UI-label section — Remarks is canonical), DIFF-1 (cross-workspace → NOT_FOUND not FORBIDDEN), fix the migration reference (rename is `0004`, title is `0003`); promote spec Status from "in progress" once the must-fix lands.

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **CQ-3:** Should the dashboard view-model `notes` identifiers (`Note`/`mapNotes`/`notesEditing`/tab id `notes`/URL segment) be renamed to `remarks` for end-to-end consistency, or is the keep-`notes`-identifiers decision intentional and final?
2. Should `createdByTitle` fall back to anything when the author is no longer an active member, or is `null` the desired behavior (current)?
