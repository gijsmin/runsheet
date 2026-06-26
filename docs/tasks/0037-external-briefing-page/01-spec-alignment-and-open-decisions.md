# 01. Spec alignment and open decisions

## Objective

Close the spec's open questions and the surface-location conflict **before** any implementation, and
edit `docs/specs/0037-external-briefing-page.md` to reflect the ratified decisions plus an Approval
Record. This task is the **gate**: tasks 02–10 may not start until the spec edits and Approval Record
land. **No code is written in this task.**

> **Applied (2026-06-25); task 01 complete.** The two design↔spec **conflicts are already resolved in the
> spec**: surface = `apps/external` (OQ-D marked RESOLVED across §"Public transport" / OQ-D / §"UI
> Notes" / §"Rollout" / §"Non-Goals"), and the new **`attendee_details`** block kind (§"Goals" /
> §"Rendering Behavior" / §"Acceptance Criteria"). The remaining task-01 work — confirm OQ-C
> (`/b/:accessKey`), make the OQ-E call (issuance a/b, recorded contingent), confirm OQ-F (regenerate) + OQ-G (`system` actor), and
> **add the Approval Record + promote status out of `draft`** — is now complete.
>
> **Amended (2026-06-25).** External access moved from a one-time briefing code + stored HMAC hash to a
> directly-stored, reusable **access key** (`access_key`/`accessed_at`/`access_count`), transport
> `POST /external/briefing/resolve` (body `{ key }`), base `external.runsheet.events`, clean URL
> `/b/:accessKey`. The spec + tasks 02–10 are updated; the Approval Record carries an amendment re-approval.

## Source files & docs

- [`docs/specs/0037-external-briefing-page.md`](../../specs/0037-external-briefing-page.md) — the spec
  to edit (esp. §"API or Handler Changes" → "Public transport", §"UI Notes", §"Open Questions",
  §"Rollout/Migration Notes").
- [`docs/specs/0033-external-order-portal.md`](../../specs/0033-external-order-portal.md) — security/
  surface parallel to align with.
- [`docs/domains/briefing-pages.md`](../../domains/briefing-pages.md) — canonical access model
  (regeneration-only invalidation; on-attendee access key; no `briefing_pages` table).
- [`packages/validation/src/templates/block-configs.ts`](../../../packages/validation/src/templates/block-configs.ts)
  — `dynamicBlockKinds` (`attendee_table`, `credential_summary`, `assigned_items`, …) and the
  `attendeeTableConfigSchema` (multi-attendee table) the block decision turns on.
- Apps inventory: `apps/api`, `apps/dashboard` (credentialed), `apps/web` (prerendered marketing),
  `apps/worker`. **No `apps/external` yet.**

## Scope

Ratify and record these decisions in the spec:

1. **Surface location → `apps/external` (overrides OQ-D).** Replace the spec's "route group in the
   non-credentialed `apps/web`" language with: a **new `apps/external` runtime app** for
   public/personal-link surfaces. State that `apps/external` **starts with attendee briefings** and is
   structured so **partner order portals and public forms** can be added later (out of scope for 0037).
   Confirm nothing in the architecture forbids this (`apps/web` is prerendered marketing; `apps/dashboard`
   is credentialed). Keep the access guarantees identical (no urql/cookies; never satisfies `requireAuth`;
   own-origin carve-out, not `DASHBOARD_ORIGIN`).
2. **OQ-C — clean URL `/b/:accessKey`** (preferred): landing captures the key in memory, scrubs it
   (`history.replaceState`), then calls `POST /external/briefing/resolve` with body `{ key }`. Record
   fragment `/b#<accessKey>` as the documented lower-log-risk alternative the implementer may choose if
   referrer/log risk is judged too high.
3. **OQ-E — issuance = key required at create (corrected `2026-06-25`).** The access key is **required**
   and allocated for **every** attendee at create via a CSPRNG column default; generate-on-demand is
   **not** the model. The create mutation (`apps/api/src/modules/attendees/mutations/*`) retries the whole
   insert on the access-key unique collision. Surfacing the link in the create result is a later dashboard
   concern (task 08). The issuance invariant holds (the access key is stored directly as a bearer secret —
   full key not logged, never in lists/exports; no backfill path).
4. **OQ-F — re-share = regenerate** (new link returned; prior links die). Confirm per the domain doc.
5. **OQ-G — opens actor = `system` + display-ID label** (no new `attendee` actor enum value).
6. **Attendee-details block decision (new).** Record the explicit choice for the design's "Attendee
   details" block:
   - **(A) New dedicated `attendee_details` block kind [preferred].** Add it to `dynamicBlockKinds` +
     a typed `attendeeDetailsConfigSchema`. Rationale: a description list is semantically a different
     block than the multi-attendee `attendee_table` (`dataSource: "guestlist_attendees"`,
     `renderMode: "row_per_attendee"`, `columns: name|email|company|status`, no custom fields).
   - **(B) Extend `attendee_table`** with `renderMode: "single_attendee_details"` — only if (A)'s blast
     radius (block registry + template-type-sets + editor insert menu + tests) is judged too large.
   Either way it stays a **dedicated** smart block (no generic description-list block), strict + typed
   (no `z.any()`). Record which option was chosen and why; task 05 implements it.
7. **Typed-node renderer placement** (decision I, later reversed): the renderer was first placed in a
   shared `@runsheet/ui` module, then **un-shared into `apps/external` on `2026-06-26`** (external is its
   only consumer; see the spec Approval Record). `apps/external` imports no dashboard chrome/auth/session
   code; the dashboard preview (task 08) is deferred.
8. **Explicit exclusions reaffirmed in the spec:** **no order/partner data** is loaded or rendered
   (even for order-sourced attendees); **no `briefing_pages` table**; no QR; no generic multi-column
   block; no generic description-list block; no downloadable-item issuing.

Add an `## Approval Record` section to the spec (matching `0026`/`0027` convention) capturing the date,
owner, and the frozen decisions above. Promote status from `draft` accordingly.

## Out of scope

- Writing any application/test code (later tasks).
- Changing the canonical access model in `docs/domains/briefing-pages.md` (it already matches; only
  the spec's surface-location prose changes).
- Designing 0038 segment/assignment resolution (only preserve the single seam).

## Implementation notes

- The spec already states most of this; the substantive edit is the **surface-location** change
  (OQ-D → `apps/external`) in §"API or Handler Changes" / "Public transport (concrete; final
  choice = OQ-C)" and §"UI Notes" (external page), plus §"Rollout/Migration Notes" (mount the app +
  its own origin allowlist).
- When recording decision 6, inspect `attendeeTableConfigSchema` in `block-configs.ts` first; the
  current shape cannot express a single-attendee description list with selected custom fields, which
  is exactly why a new kind is preferred. Cross-link the chosen option to task 05.
- Keep the change set tight and reviewable; this is a docs-only PR that unblocks the rest.

## Acceptance criteria

- [x] **(done 2026-06-25)** Spec 0037 says the external surface is **`apps/external`** (a new runtime
      app for public/personal-link surfaces, briefings first, portals/forms later out of scope); the
      old `apps/web` route-group language is removed/replaced.
- [x] **(done 2026-06-25)** OQ-C, OQ-E, OQ-F, OQ-G are recorded with the resolutions above; OQ-E is explicitly framed as a
      final decision contingent on the create UX, recommendation = option (a). *(OQ-D already
      resolved → `apps/external`.)*
- [x] **(done 2026-06-25)** The attendee-details block decision is recorded in the spec as the new
      `attendee_details` block kind (option A preferred; option B `attendee_table` `renderMode`
      fallback noted); cross-link to task 05.
- [x] **(done 2026-06-25)** The spec reaffirms: no order/partner data, no `briefing_pages` table, no QR, no generic
      multi-column / generic description-list block, no downloadable-item issuing.
- [x] **(done 2026-06-25)** An `## Approval Record` is added; status promoted out of `draft`.
- [x] **(done 2026-06-25)** No code changes in this task.

## Tests

- None (docs-only). Validation = a docs-consistency read (terminology, spec/task cross-links resolve,
  no contradictory surface-location statements remain). Optionally run `pnpm ai:check`.

## Dependencies & order

- **Depends on:** nothing. **Blocks:** all of 02–10 (hard gate). Land this PR first.
