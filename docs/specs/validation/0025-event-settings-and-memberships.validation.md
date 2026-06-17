# Validation: 0025 - Event Settings and Memberships

Source spec: `./docs/specs/0025-event-settings-and-memberships.md` (declared status: draft)
Task dir: `./docs/tasks/0025-event-settings-and-memberships/` (00–12)

## Status

- Implementation status: **Partial** (the v2 "create-event-aligned" General redesign has not shipped; backend hardening + memberships + date editor are in)
- Confidence: **High**
- Risk level: **Medium**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `events/memberships/resolvers.integration.test.ts`, `events/dates/resolvers.integration.test.ts`.

The backend (dual-key write gate, grant escalation prevention, self-lockout, workspace-filtered membership repo, archived-event policy) and the v2 inline date editor are solid. Two things keep this Partial: the **v2 General page redesign is unbuilt** (still v1 SettingsPanel + a Status block + standalone archived banner the spec says to remove), and there is a **Medium auth-ordering leak** on the event-date mutations (CQ-001). Several Task-02 backend regression/permission-matrix tests are also missing.

## Scope reviewed

dashboard `routes/.../events/$eventSlug/settings/{route,index,memberships/index}.tsx`; `modules/events/components/{event-general-settings-view, event-general-settings/{event-identity-settings-panel,event-status-section,field-rows}, event-dates-settings-section, event-date-ranges-section, event-date-row, show-day-toggle, event-danger-zone-section, event-memberships-page, event-members-view}.tsx`; `hooks/{use-event-settings-form,use-event-dates,use-event-dates-autosave}`; `lib/{event-settings-autosave,event-date-form,event-date-chip,event-date-refresh,event-role-change-plan}.ts`; backend `events/mutations/{update-event,create-event-date,update-event-date,remove-event-date,grant-event-membership,revoke-event-membership}.ts`, `helpers/permissions.ts`, `memberships/grantability.ts`, `queries/event-memberships.ts`, `event-memberships.repo.ts`; tests above.

## Spec/task implementation matrix

Selected rows (full set in the workflow output):

| Item | Status | Evidence | Notes |
|---|---|---|---|
| Settings route + General + Memberships sub-pages | Implemented | `settings/{route,index,memberships/index}.tsx` | |
| General reads/writes description + location (empty→null) | Implemented | `event-settings-autosave.ts:109-135`; `update-event.ts:16-17` | |
| **General matches v2 card layout (Event basics + Dates only)** | **Different** | `event-general-settings-view.tsx:50-68` renders v1 `EventIdentitySettingsPanel` + Status + danger zone | DIFF-001 (spec Status admits v2 "not yet shipped") |
| **v1 read-only Status block removed from General** | **Missing** | `event-general-settings-view.tsx:57` `<EventStatusSection/>` | DIFF-002 |
| **Standalone archived banner → inline AlertMessage in basics card** | **Different** | standalone `<p>` at `:44-48`; no inline AlertMessage | DIFF-003 |
| **Lifecycle actions exclusively in 0024 shell header** | **Different** | `EventDangerZoneSection` on General `:67`; shell has no lifecycle menu | DIFF-004 (0028 boundary) |
| Inline date row editor + quick-add chips + ShowDay pill | Implemented | `event-dates-settings-section.tsx`, `event-date-row.tsx`, `show-day-toggle.tsx` | v2 date editor IS shipped |
| **Reusable EventBasicsSection / EventBasicsSettingsForm / EventBasicsCreateForm** | **Missing** | none exist (only `EventIdentitySettingsPanel` + field rows) | DIFF-005 (0028 can't reuse spec-named primitives) |
| Date validation helper (overlap half-open, banner, precedence) | Implemented | `event-date-form.ts:60-108` (+ 28-case test) | strong |
| Backend dual-key gate (`event.settings.manage` + `event.update`) | Implemented | `helpers/permissions.ts:109-129`; `update-event.ts:27` + date mutations | |
| Grant escalation prevention + self-lockout | Implemented | `grantability.ts:26-137` | unit-tested (not integration) |
| Archived-event policy blocks grant/revoke + date edits | Implemented | `assertEventEditable` in all 5 mutations; tests | but ordering leak — CQ-001 |
| `eventMemberships` manager-only + workspace-filtered repo | Implemented | `queries/event-memberships.ts:82-96`; `repo:66-90` | repo isolation not integration-tested |
| Remove v1 `EventDatesEditor`/`EventDateFormDialog` | Implemented | neither file exists | v1 modal swept |
| **Backend regression tests (description/location write/clear/max-length + activity deltas)** | **Missing** | `UPDATE_EVENT` doc selects only `{id name}` | TEST-001 (Task 02 gap) |
| **Permission-matrix tests for updateEvent (settings/update/both/neither)** | **Missing** | only the archived test exists | TEST-002 |

## Implementation vs spec differences

- **DIFF-001/002/003/005 — v2 General redesign not shipped.** Code is v1 SettingsPanel + Status block + standalone archived banner; spec v2 calls for a create-event card layout, status only on the shell header, inline archived AlertMessage, and reusable `EventBasics*` primitives. Spec §Status itself concedes v2 "has not yet shipped." **Per the owner directive (do what the spec requires; don't excuse as MVP), this is a must-resolve:** either **build v2**, or **formally rewrite the spec/§UI Notes to bless the shipped v1 layout** — don't leave both as conflicting truth. (My lean: the spec's stated direction is v2; treat as a build gap unless you decide to bless v1.)
- **DIFF-004 — Lifecycle (danger zone) lives on Settings → General**, but the spec says lifecycle is 0028-owned and belongs in the 0024 shell header. *Unclear — cross-spec ownership with 0028.* The shell currently has no lifecycle menu, so removing the General danger zone now would leave no entry point until 0028 ships the header menu. See Open Q.
- **DIFF-006 — Per-card/per-field save status, not a single page-head "Saved/Saving" tag.** *Both acceptable* — if v2 is pursued, add the aggregate tag.
- **DIFF-007 — i18n keys under `events.dates.*`** (spec said `events.settings.general.dates.*`). *Both acceptable* — the reusable date editor sensibly lives outside `settings.general`. Update spec key refs.
- **DIFF-008 — Last-date remove lock is unconditional** (ignores event status), so a draft event can't remove its last date in the UI (backend allows it). *Both acceptable* — minor UX over-restriction; optionally thread `event.status`.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-001 (security, *verified*) — Event-date mutations check editability before authorization (archived-status info leak).** `createEventDate`/`updateEventDate`/`removeEventDate` call `assertEventEditable(event)` (throws `INVALID_INPUT 'Event is archived'`) **before** `requireEventSettingsWritePermission`, so an authenticated non-member/under-privileged caller probing these on an archived event gets `INVALID_INPUT` instead of `FORBIDDEN` — disclosing the event's archived state. `update-event.ts` and the membership mutations correctly authorize first, so the codebase is internally inconsistent. `create-event-date.ts:14-21`; `update-event-date.ts:20-27`; `remove-event-date.ts:14-22`. **Impact:** status info leak (not auth bypass — write still blocked). **Rec:** reorder `requireEventSettingsWritePermission` before `assertEventEditable` in all three; add an unauthorized-caller test. Small change.

### Low
- **CQ-002 (readability) — `getChipRowDefaults` unknown-kind fallback unreachable for typed callers** (`event-date-chip.ts:49-51`); defense-in-depth only. Accept.
- **CQ-003 (error-handling) — Debounced date-refresh failure swallowed** (`use-event-dates.ts:74-79` `catch(() => undefined)`); Task 05 asked for a stale/refresh-error notice (`events.dates.banner.networkError` exists). **Rec:** surface a soft "couldn't refresh" state. Small change.
- **CQ-004 (architecture) — Lifecycle/edit surface split across General + shell** contradicts the spec's single-edit-surface boundary (ties to DIFF-004). **Rec:** resolve with 0028.

## Test coverage findings

- **Existing (strong):** `dates/resolvers.integration.test.ts` (overlap/touching-boundary/end≤start/draft-zero-dates/active-last-date/archived-reject/ordering — 11 cases); `memberships/resolvers.integration.test.ts` (workspace-scope reject, cross-ws member, deleted-event NOT_FOUND, duplicate CONFLICT, manager-only, archived grant/revoke denied); `grantability.test.ts` (subset accept/reject, self-lockout); invitation event-grants suite (50+); dashboard `event-date-form.test.ts` (28), `event-settings-autosave.test.ts` (18), `event-date-chip`/`event-date-refresh` tests.
- **Missing (Task 00/01/02-required):** `updateEvent` **description/location persist + clear-to-null + max-length rejection + activity deltas** (the test's `UPDATE_EVENT` doc only selects `{id name}` — even the existing test can't observe these); **dual-key permission matrix** (settings-only / update-only / both / neither / Owner-Admin) across updateEvent + date paths; `eventMemberships` **workspace-isolation** integration (foreign eventId/memberId/combined); **grant-escalation FORBIDDEN** + **self-lockout** at the resolver (only unit-tested on the pure helper); `event.membership_revoked` **metadata-shape** assertion (test only counts rows); `getLockedRemoveRowId` helper unit test; the three date-mutation **unauthorized-caller** tests (would catch CQ-001).
- **Recommended:** all of the above (these are spec-required and security-relevant).

## Dead code and duplication

- **Unused:** `status.title`/`status.statusLabel` i18n keys (only the to-be-removed Status section uses them) — sweep if DIFF-002 actioned.
- Two parallel date save-state mechanisms (per-card + per-field) vs the spec's single page-head tag — consolidate if v2 pursued.

## Readability, comments, and JSDoc

- `create-event-date.ts:14-21` — the editable-before-auth ordering is easy to copy to new mutations; fix + comment (CQ-001).
- `event-date-chip.ts:50-51` — note the unknown-kind fallback is runtime-drift defense only (CQ-002).

## Security, permissions, and data consistency

- **SEC-001 (external-access) — Medium:** archived-status disclosure via date mutations (CQ-001) — authorize first.
- **SEC-002 (authorization) — Low/positive (but under-tested):** grant escalation prevention + self-lockout enforced server-side, only unit-tested; revoke metadata shape unasserted. Add resolver-level integration tests.
- **SEC-003 (workspace-isolation) — Low/positive (but under-tested):** `eventMemberships` repo always filters `workspaceId`; no cross-workspace integration test. Add foreign-eventId/memberId/combined cases.

## Recommended action plan

1. **Must fix (do now):**
   - **CQ-001 / SEC-001** — reorder `requireEventSettingsWritePermission` before `assertEventEditable` in the three event-date mutations (stop the archived-status leak; match `update-event`/membership ordering).
   - **TEST-001 + TEST-002** — add `updateEvent` description/location persist/clear/max-length + activity-delta tests (and extend the `UPDATE_EVENT` doc to select those fields), plus the dual-key permission matrix across updateEvent + date paths (Task 00/01/02 explicit).
   - **DIFF-001/002/003/005 — resolve the v2-vs-v1 General conflict:** build v2 (the spec's direction) **or** rewrite spec §Implementation Notes/§UI Notes/§Reusable-component plan to document the shipped v1 layout. Per the owner directive, don't leave an unimplemented spec requirement as an unstated MVP cut.
2. **Should fix soon:** SEC-003 (eventMemberships workspace-isolation tests); SEC-002 (resolver-level grant-escalation/self-lockout/revoke-metadata tests); `getLockedRemoveRowId` test; decide DIFF-004 (lifecycle placement) with 0028.
3. **Nice to have:** DIFF-006 (page-head save tag if v2), CQ-003 (surface refresh failures), DIFF-008 (status-aware last-date lock), DIFF-007 (i18n namespace), sweep orphan status keys.
4. **Spec/documentation updates:** DIFF-001/004/007 as above; update the spec's "Backend: none" claim to record the shipped backend hardening (dual-key gate, grantability, self-lockout, workspace-filtered repo, safe revoke metadata).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-001/005:** Is the v2 create-event-aligned General redesign still the forward direction (build it), or do you want to bless the shipped v1 SettingsPanel + fields and rewrite the spec? (Determines whether the missing `EventBasics*` primitives + card layout are build-gaps or spec-cleanup.)
2. **DIFF-004:** Should event lifecycle (archive/restore/delete) live in the 0024 shell header (per spec) or stay on Settings → General as shipped? Removing it from General now leaves no lifecycle entry point until 0028 ships the header menu — coordinate with 0028.
3. **DIFF-008:** Should the last-date remove lock consider event status (draft events may legitimately reach zero dates server-side), or is the conservative unconditional lock acceptable UX?
4. Per the spec Open Question: should implicit Owner/Admin workspace-wide event access be surfaced read-only beside explicit memberships?
