# Validation: 0008 - Workspace Invitation Event Grants

Source spec: `./docs/specs/0008-workspace-invitation-event-grants.md`
Task dir: `./docs/tasks/0008-workspace-invitation-event-grants/` (01–08)

## Status

- Implementation status: **Mostly complete**
- Confidence: **High**
- Risk level: **Low**

Verification: typecheck/lint/unit PASS; `apps/api` integration PASS incl. `event-grants.integration.test.ts` (28 cases) + `event-grants.test.ts` (~25 pure cases). Backend grant validation + accept-time materialization are correct, atomic, and exceed the spec (an extra subset-escalation check). The gaps are **dashboard-side**: one Medium edit-flow bug (stale grant blocks resend), a missing positive affordance, and imprecise row-error placement. Backend security/isolation are solid.

## Scope reviewed

`workspaces/invitations/event-grants.ts` (validate + materialize), `mutations/invite-workspace-member.ts`, `invitations/{mutations,helpers}/accept-workspace-invitation.ts`, `invitations/{activity,fields,mapper}.ts`, `members/constants.ts`, `events/memberships/grantability.ts`; `schema/workspace-invitations.ts` (event_grants JSONB + CHECK); `loaders/{events,roles}.ts`; `core/activity/metadata.ts`; `packages/validation/{operational-event-permissions,workspace}.ts`; dashboard invite dialog + invitation drawer + shared `invitation-event-access-editor/*` + `classify-invitation-event-grant.ts` + `build-grant-replacement-payload.ts`; `i18n/members.ts`; tests above.

## Spec/task implementation matrix

| Item | Status | Evidence | Notes |
|---|---|---|---|
| AC1/AC2: 0001/0006 cross-reference 0008 | **Unclear** | schema present; did not open 0001/0006 to confirm pointer text | doc-amendment ACs (task 01); verify |
| AC3: invite validates every grant + stores verbatim | Implemented | `event-grants.ts:35-78` (dup, exists, ws, archived, `event.members.manage`, role scope, subset-escalation) | adds extra escalation check (stricter) |
| AC4: accept materializes atomically, skips stale, tolerates unique violation w/o 2nd activity | Implemented | `materializeInvitationEventGrants` :81-140 inside accept tx; skip 96-113; swallow 124-138 | all stale conditions covered |
| AC5: member_invited metadata = `{event_id,role_id}` only; membership_granted once per row | Implemented | `activity.ts:22-27`; granted only after create | |
| AC6: invite dialog Event-access gated; add/remove; shared error map | Implemented | controller :67-83; `submit-invite-member.ts` | row error attaches to LAST draft row (DIFF-04) |
| AC7: workspace-wide event role → read-only "All events" pill, no eventGrants sent | Implemented | `roleCollapsesToAllEvents` + backend `workspaceRoleGrantsAllEvents` both call shared `roleGrantsAllEvents` | single shared list (no drift) |
| AC8: drawer canonical edit; valid="Will receive on accept", stale="Will not apply"; preserve on failure | **Partial** | full-replacement + stale badge present; **no "Will receive on accept" affordance** | DIFF-02 + DIFF-03 |
| AC9: resend replaces grants; prior discarded with revoked row | Implemented | `invite-workspace-member.ts:102-130` (`superseded_by_resend`); integration-tested | |
| AC10: workspace isolation server-side | Implemented | validator ws check :44-49; materializer :100; isolation test :967-1011 | |
| AC11: activity metadata excludes tokens/hashes/URLs | Implemented | denylist; `activity.test.ts:110-117` | |
| AC12: copy under `members.eventAccess.*` | Implemented | `members.ts:126-173` | key names diverge (DIFF-01); willReceiveOnAccept absent (DIFF-02) |
| eventAccessSummary.specificEventCount = unique non-stale | **Different** | `fields.ts:50` returns raw `eventGrants.length` (includes stale) | DIFF-05 (preview-only) |

## Implementation vs spec differences

- **DIFF-02 (*verified*, implementation incomplete) — No "Will receive on accept" affordance on valid grant rows.** Spec L644/L883/AC8 require it + a `willReceiveOnAccept` i18n key; neither exists (`grant-list.tsx:44-127` renders only the role select + the stale badge). Cosmetic/affordance-only. **Add** the affordance + key, or amend the spec.
- **DIFF-03 (*verified*, → CQ-01) — Stale grant in the drawer blocks all inline edits.** `buildGrantReplacementPayload` passes stale grants through; the backend rejects stale grants at invite time, so any add/role-change on an invite that already has a stale grant fails the whole resend until the stale row is removed. *Needs decision* — see Open Q.
- **DIFF-04 (*verified*) — Invite-dialog row-level error always attached to the last draft row** (the classifier carries no `targetGrant`; `submit-invite-member.ts:67-77`), and it's actually rendered as a single section-level message. UX-only; backend is all-or-nothing with no per-row id. Surface at form level or thread a `targetGrant` when derivable.
- **DIFF-01 — i18n keys flatter than spec** (`invite.allEventsTitle`/`allEventsHelper`; `invitation.willNotApply*`). *Spec outdated* — update §UI Notes.
- **DIFF-05 — `specificEventCount` counts stale grants** (`eventGrants.length`) vs spec's "unique non-stale." *Both acceptable* — preview-only. Filter or relax spec.
- **DIFF-06 — Invite adds a subset-grantability (anti-escalation) check** beyond the spec's stated rules. *Spec outdated* — document it.

## Code quality findings

### Critical / High — none.

### Medium
- **CQ-01 (bug, *verified*) — Stale grant in pending-invitation drawer blocks resend edits.** When an invite already has a stale grant (deleted/archived event or deleted role), the drawer's add/role-change resubmits the full `eventGrants` payload **including** the stale `(eventId,roleId)`; the backend invite validator rejects stale grants (`event-grants.ts:42` NOT_FOUND, `:50-52` INVALID_INPUT, `grantability.ts:37-39`), so the whole resend fails. Only removing the stale row first works. `invitation-details-tab.tsx:68-83,104-113`; `build-grant-replacement-payload.ts:38-63`. Surfaces as a generic toast. **Rec:** filter classified-stale rows out of the replacement payload before submitting an add/role-change (backend skips them at accept anyway); add a regression test. Small change.

### Low
- **CQ-02 (error-handling) — Row-level error misattributed to the last draft row** (DIFF-04). Cosmetic. Small change.
- **CQ-03 — `specificEventCount` counts stale grants** (DIFF-05). Small change.
- **CQ-04 (architecture) — Grant validation reads run outside the invite transaction** (benign TOCTOU). `invite-workspace-member.ts:82-87`. Accept-time re-validation is authoritative; acceptable — optionally add a comment. Small change.

## Test coverage findings

- **Existing (strong):** `event-grants.test.ts` (~25 pure cases), `event-grants.integration.test.ts` (28 DB cases: validation incl. archived/cross-ws/no-manage/role variants; materialization; idempotency; skip branches; rollback; resend; stale-resolve; summary; isolation; no-inviter-recheck); dashboard helper tests.
- **Missing:** drawer edit when a stale grant is present (CQ-01 path, end-to-end); positive custom-event-role-in-same-workspace grant succeeds (only mismatch-reject tested); re-parented-event skip at accept (only pure unit covers ws-mismatch skip); `specificEventCount` with a stale stored grant (DIFF-05).
- **Weak:** `event-grants.integration.test.ts:464` title claims "exactly two DataLoader-batched loads" but **asserts no load count** — the N+1 guarantee (spec Test Plan) is effectively unverified.
- **Recommended:** add a real N+1 assertion via `vi.spyOn(repos.events.findByIds/repos.roles.findByIds)`; the stale-resend regression; the positive custom-role case; re-parented-event skip; empty-eventGrants-clears-prior; `specificEventCount`-with-stale.

## Dead code and duplication

- **Unused:** `mapInviteError` back-compat wrapper (`invite-error-map.ts:88-90`) — both dialog + drawer use `classifyInviteError` directly. Confirm no importers, then remove.
- **Duplication:** grant dedup-by-`(eventId,roleId)` implemented in 5 places (validator, materializer, invite-payload builder, draft helper, replacement-payload builder). Acceptable across the package boundary; consider a shared `dedupeGrants` per side. Low.

## Readability, comments, and JSDoc

- `event-grants.integration.test.ts:566-617` — trim the contradictory narrative comment in the idempotency test to the final approach.
- `grant-list.tsx:45-47` — when DIFF-02 is resolved, render the valid-row affordance so the valid/stale states are symmetric/self-documenting.

## Security, permissions, and data consistency

All **Low / positive**:
- **SEC-01 (authorization):** per-grant authz unions workspace-role + event-membership permissions + subset-escalation check; accept-time materialization deliberately does **not** re-check inviter permissions (uses stored validated grants) — matches spec, well-tested.
- **SEC-02 (workspace-isolation):** cross-ws event refs rejected at invite + skipped at accept; custom event roles bound to the event's workspace.
- **SEC-03 (validation):** a minor event-existence enumeration oracle exists (a caller with invite permission can distinguish "event in another workspace" INVALID_INPUT from "doesn't exist" NOT_FOUND) — matches the spec's documented validation order; very low risk (UUIDs, requires invite permission). Reorder if undesirable.
- **SEC-04 (transaction):** materialization + activity + event_memberships all in the accept tx; non-unique error rolls back; metadata denylist applied.

## Recommended action plan

1. **Must fix before production:** none.
2. **Should fix soon:** **CQ-01** — stop sending stale grants in the drawer resend payload (+ regression test); add a real N+1/batch-load assertion to the eventGrants resolver test (its title already claims it).
3. **Nice to have:** DIFF-02 (add the "Will receive on accept" affordance), CQ-02/DIFF-04 (row-error placement), CQ-03/DIFF-05 (non-stale count), positive custom-role + re-parented-event + empty-clears tests, remove `mapInviteError` if unused.
4. **Spec/documentation updates:** DIFF-01 (flat i18n keys), DIFF-06 (document the subset-grantability check), confirm AC1/AC2 doc amendments landed in 0001/0006, DIFF-05 (count wording), DIFF-02 (affordance requirement).

## Open questions for Gijs

> **All open questions resolved 2026-06-17.** Decisions are recorded in [the overall summary](0000-overall-validation-summary.md#resolved-decisions-2026-06-17-owner) (§Resolved decisions); the questions below are retained as the record of what was decided.


1. **DIFF-03/CQ-01:** When a pending invitation has a stale grant, should the drawer silently drop stale grants on the next edit (frontend filter — recommended), or should the backend tolerate already-stored stale grants on resend? Current behavior blocks edits until the stale row is removed.
2. **DIFF-05:** Should `specificEventCount` reflect only grants that will materialize (non-stale) or the raw stored count?
3. **AC1/AC2:** Did the doc amendments to 0001 and 0006 (task 01) actually land? (Out of code scope; unverified.)
4. **DIFF-04:** Given the all-or-nothing invite mutation returns no per-grant id, is the "last draft row" / form-level error placement acceptable?
