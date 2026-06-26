# 01. Spec reconciliation and domain-doc targets (0038A)

## Objective

Carry the assignment model into the documentation layer: confirm the (already-reconciled) spec and
**record the exact domain-doc edits** that ship **with** the 0038A implementation. Domain docs describe
*shipped* behavior, so the content edits land when 0038A code lands — this task fixes the precise
targets so they are not rediscovered later.

## Scope

1. Confirm the spec edits are in place (evaluator wording, supersede targets, doc paths, OQ-A mechanical
   safety, seam precision, OQ-I → partial indexes, resolution-source log enum, migration mechanics).
2. Record the precise domain-doc replacements (below) for application during 0038A implementation.
3. Add an Approval Record entry to the spec on owner approval.

## Files likely touched

- `docs/specs/0038-template-assignment-and-guestlist-segment-matching.md` (Approval Record only, on approval).
- `docs/domains/briefing-pages.md` — *applied with 0038A implementation* (recorded here).
- `docs/domains/templates.md` — *applied with 0038A implementation*.
- `docs/domains/guestlists.md` — *applied with 0038A implementation*.
- `docs/domains/activity.md` — *applied with 0038A implementation*.

## Implementation steps

1. **briefing-pages.md** — replace the `briefing_template_id`-only selection statement (≈"A guestlist
   selects the briefing template its attendees use by setting `briefing_template_id`") with: assignment
   precedence (guestlist → event-default → none), the `disabled` opt-out, and the **event-default
   exclusion for briefing** (OQ-A). The `briefing_template_id` column is **removed** in 0038A.
2. **templates.md** — change the briefing-template description from `briefing_template_id` to the
   `template_assignments` model (guestlist-level slot is the current briefing target).
3. **guestlists.md** — replace the verbatim *"There is no event-level default briefing template in
   MVP"* with the gated event-default description; document that the `briefing_template_id` column is
   **removed** in 0038A and briefing assignment is via `template_assignments` (no compat field).
4. **activity.md** — populate the "Template Activity (future)" section with `template.assignment_set` and
   `template.assignment_cleared` (metadata `{template_type, guestlist_id?, segment_id?, mode, template_id?}`,
   no secrets); target `event`/`guestlist`.
5. On owner approval, add `## Approval Record` to the spec.

## Acceptance criteria

- [ ] No stale "no evaluator" / "net-new evaluator" / "no assignment table" claims remain in the spec.
- [ ] Doc references use real paths (`docs/domains/*`, `docs/product/glossary.md`).
- [ ] Domain-doc edit targets are recorded precisely (file + sentence) for 0038A application.
- [ ] Event-default is documented as **gated/off-by-default**, never as automatic exposure.

## Tests

- Docs-only; no automated tests. `pnpm ai:check` if any agent/spec/task parity is affected.

## Dependencies

- **Depends on:** — (first task). **Blocks:** 02.

## Non-goals

- `docs/product/glossary.md` **Segment** entry and `docs/domains/attendees.md` segment mention (these are **0038B**, gated by OQ-B).
- Enabling event-default briefing exposure.

## Safety checks

- Domain docs must describe **shipped** behavior — do not assert event-default exposure or segments.
- Document that `guestlists.briefing_template_id` is **removed** in 0038A (clean refactor); briefing assignment is via `template_assignments` — no compat field, no migration-window language.
- No `access_key`, order/partner, or `briefing_pages` content introduced.
