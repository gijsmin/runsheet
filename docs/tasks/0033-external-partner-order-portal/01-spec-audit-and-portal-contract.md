# 01. Spec audit and portal contract (approval gate)

## Objective

Ratify spec 0033 so implementation can start: re-verify its verified-state claims and the two
load-bearing gate rules, close the open questions with the defaults recorded below, add the Approval
Record, and confirm the cross-folder dependency map against 0032 as actually landed. **This task is
the gate: tasks 02–10 are blocked until it is complete, and implementation must not start while the
spec remains draft.** Executed by a future session with owner sign-off — the task-set creation pass
deliberately did not promote the spec.

## Source files & docs

- [`docs/specs/0033-external-order-portal.md`](../../specs/0033-external-order-portal.md) — whole
  spec, esp. §Portal Authorization Model, D7/D8/D9, §Open Questions.
- [`docs/specs/0032-partner-orders-and-internal-review.md`](../../specs/0032-partner-orders-and-internal-review.md) — the model this spec consumes; §Boundary matrix must stay identical in both.
- [`docs/ai/SPEC_TEMPLATE.md`](../../ai/SPEC_TEMPLATE.md) — status vocabulary + Approval Record shape.
- [0032 task 01](../0032-partner-orders/01-spec-audit-and-sequencing.md) — must be complete first.

## Scope

1. **Re-verify the two load-bearing gate rules in the spec text** (both correct at task-authoring
   time; confirm no later edit regressed them):
   - **Resolution order:** `o.status == 'closed'` → honest closed state page **before**
     `!o.portalActive` → generic unavailable (§Portal Authorization Model pseudocode + D7). A valid
     key to a closed order is honest; a revoked/inactive **live** portal leaks no order state. Any
     wording that routes revoked portals to a closed page is a regression — stop and fix before
     approving.
   - **Dual gates (D8):** the deadline gate is unblocked only by extending/clearing `deadline_at`;
     reopen unblocks only the lifecycle read-only gate; approved + past-deadline requires **both**.
     Any "extend the deadline or reopen" phrasing that lets reopen bypass the deadline is a
     regression.
2. **Re-verify the spec's "verified current state" claims** at execution time: `apps/external`
   serving `b.$accessKey.tsx` with `/o` reserved; `POST /external/briefing/resolve` pattern
   (rate-limit buckets, `no-store`/`no-referrer`, per-path CORS delegation, CSRF exemptions);
   access-key helper; shared `@runsheet/template-renderer/react`; activity actor column is text with
   TS values `["user","system"]` (so `partner_contact` is a TS-level addition, no migration) and the
   issuing enum already contains `partner_contact`.
3. **Close the spec's two open questions** (owner decision; recorded defaults):
   - *Portal-open debounce window*: reuse the briefing 30-minute window.
   - *Read-only visibility after decline*: declined orders stay visible read-only until `closed`.
4. **Confirm the cross-folder dependency map** (README) against 0032's actual task state — every
   seam this folder consumes (key storage + `portal_active`, scoped rows + note-clear rule, counting
   helpers + advisory lock, transition table, activity registry split, block contract) exists or has
   a landed 0032 task.
5. **Set spec status to approved and add the Approval Record**, noting the OQ resolutions.

## Out of scope

- Any code change (tasks 02+); editing 0032 or its folder (owned there).
- Reopening locked decisions: key-only auth with a stored key; POST-body transport; one shared key
  with partner-level attribution; no free-text requests; approval-mode-at-submit; honest-vs-generic
  state split; no new RBAC keys.

## Implementation notes

- The §Boundary ownership matrix must remain byte-identical in both specs — if 0032's ratification
  amended it, mirror before approving.
- This spec triggers exactly two stored transitions (`sent → submitted`, `changes_requested →
  submitted`); everything else is internal (0032). Any drift here changes task 07's shape — reconcile
  before approving.

## Acceptance criteria

- [ ] Both gate rules confirmed present and unambiguous in the ratified text (quote them in the
      Approval Record).
- [ ] Verified-state claims re-checked; drift reconciled.
- [ ] Both OQs carry recorded owner decisions (defaults above or documented overrides).
- [ ] Cross-folder map confirmed against 0032's landed tasks.
- [ ] Spec status `approved` with Approval Record; ownership matrix identical in both specs.

## Tests

None (docs-only task). The gate is the Approval Record plus this file's checklist.

## Dependencies & order

- **Depends on:** 0032 task 01 (stable spec pair). **Blocks:** every other task in this folder.
