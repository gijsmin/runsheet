# 09. Segment validation gate (OQ-B) — DECISION ONLY, NO CODE

## Objective

Answer the segment product questions (**OQ-B**) and record the decisions in the spec's Approval Record.
This task is a **hard gate**: it produces decisions, not code. **Tasks 10 and 11 are blocked until this
task records explicit owner answers.**

> **Gate rule (verbatim):** *Tasks 10 and 11 MUST NOT be started, implemented, estimated as
> implementation-ready, or partially coded until task 09 records explicit owner decisions for OQ-B.*

## Scope

Resolve and record the five segment-validation questions and their downstream impact review.

## Files likely touched

- `docs/specs/0038-template-assignment-and-guestlist-segment-matching.md` (Approval Record / decisions only).

## Implementation steps (decision capture)

1. **"Security" classification:** is it a **guestlist**, a **segment under Crew**, or a **custom-field value**?
2. **Cardinality:** is segment **one-per-attendee** or many?
3. **Locality:** is segment **guestlist-local** (recommended) or **event-global**?
4. **Effect:** does segment affect **assignment only, filtering only, or both**?
5. **Surface impact review:** import/export, attendee bulk-edit, and filtering/sorting impacts reviewed and recorded.
6. Record the answers + rationale in the spec Approval Record; only then unblock tasks 10/11.

## Acceptance criteria

- [ ] All five questions have explicit, recorded owner answers.
- [ ] The import/export + bulk-edit + filter/sort impact is reviewed and written down.
- [ ] The spec Approval Record captures the decisions.
- [ ] Until all of the above exist, tasks 10 and 11 remain **BLOCKED**.

## Tests

- None (decision task).

## Dependencies

- **Depends on:** — (independent; can be answered any time). **Blocks:** 10, 11.

## Non-goals

- Any schema, migration, repo, resolver, API, or UI work (those are 10/11, blocked).

## Safety checks

- **No code** in this task — decisions only.
- Do not pre-build or "scaffold ahead" segments while OQ-B is open.
- Recommended defaults (guestlist-local, one-per-attendee, DB-enforced) are **proposals**, not decisions, until the owner confirms.
