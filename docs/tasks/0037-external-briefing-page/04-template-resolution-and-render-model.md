# 04. Template resolution and render model

## Objective

Build the server-side resolution + render pipeline that turns a bounded attendee context into a fully
**resolved, safe, typed render model**: select the guestlist's `briefing_page` template through a
single seam, load a bounded `BriefingData` bag (no order/partner data), resolve variables, evaluate
conditionals server-side (omitting hidden branches), expand dynamic blocks read-only, and mint
time-bounded media URLs — never exposing storage keys or raw HTML.

## Source files & docs

- [`packages/validation/src/templates/content-validation.ts`](../../../packages/validation/src/templates/content-validation.ts)
  — `validateTemplateContent` entry point; the renderer is the **sibling walk** of this validator.
- [`packages/validation/src/templates/variable-catalog.ts`](../../../packages/validation/src/templates/variable-catalog.ts)
  — `briefing_page` variable allow-list (`event.{name,date,location,contactEmail}`,
  `guestlist.{name,callTime}`, `attendee.{firstName,lastName,fullName,email}`, `attendee.customField.*`,
  `credential.{name,collectionPoint}`, `assignedItems.count`). `isVariableAllowedForType`.
- [`packages/validation/src/templates/condition-catalog.ts`](../../../packages/validation/src/templates/condition-catalog.ts)
  — `attendee.{status,source}`, `attendee.customField.*`, `assignedItems.{item,category}`,
  `guestlist.id`; operator specs. `conditional.ts` for `ALL`/`ANY` evaluation shape.
- [`packages/validation/src/templates/block-configs.ts`](../../../packages/validation/src/templates/block-configs.ts)
  — `dynamicBlockKinds`; `block-registry.ts` + `template-type-sets.ts` for which blocks/marks are
  valid on `briefing_page`. `media.ts`, `safe-url.ts` (`isSafeHref`).
- [`apps/api/src/modules/files/resolvers.ts`](../../../apps/api/src/modules/files/resolvers.ts) —
  presign + `WeakMap` cache to reuse for `template_media` → derived URL; event image via
  `events.image_file_id`.
- Guestlist FK: `guestlists.briefing_template_id`. Templates repo:
  `apps/api/src/modules/templates/` + `packages/database/src/repositories/`.
- Spec §"Template Resolution", §"Rendering Behavior", §"Concepts / Terminology" (allowed context),
  §"Fallback / Failure Behavior".

## Scope

1. **`resolveBriefingTemplateForAttendee(ctx, attendee)` — the SINGLE seam.** This is the **only** place
   template selection happens (no scattered reads of `guestlists.briefing_template_id`):
   - `tplId = attendee.guestlist.briefing_template_id`; if absent → `NO_TEMPLATE` ("not published yet").
   - load by id; if missing / `deletedAt` / `status === 'archived'` / `eventId !== attendee.eventId` /
     `type !== 'briefing_page'` → `UNAVAILABLE_LOGGED` (generic unavailable + admin-alert in task 09).
   - 0038 later replaces **only** this body with `resolveTemplate(attendee, 'briefing_page')`.
2. **New module `apps/api/src/modules/briefing/render/`** — the resolver/render code (keep all backend
   resolver/render logic under this module).
3. **Bounded `BriefingData` bag** loaded from catalog-allowed sources **only**: attendee, guestlist,
   attendee custom-field values, **non-deleted** assigned items (+ item + category), event, event
   dates, template media. **No order/partner load** — even for order-sourced attendees.
4. **Variable resolution:** resolve only variables allowed for `briefing_page` per `variable-catalog.ts`.
   Off-catalog → empty; **missing required → empty string** (graceful, never an error).
5. **Conditional evaluation (server-side):** `ALL`/`ANY` over `condition-catalog.ts`. **Hidden
   subtrees are omitted from the output payload** (never sent to the client). A stale referenced id →
   the branch evaluates false. (`segment` becomes evaluable only once 0038C lands — not here.)
6. **Dynamic block expansion (read-only):** expand the dynamic blocks valid for `briefing_page` per
   `block-registry.ts` (`attendee_table`, `credential_summary`, `assigned_items`, and the new
   `attendee_details` from task 05) into resolved read-only models. No download/issue.
7. **Media/file resolution:** resolve each `file_id` via the Files domain — must be kind
   `template_media`, uploaded, **not deleted**, and **same event**; mint a derived **time-bounded** URL
   (reuse the files presign + `WeakMap` cache). The kind/event/uploaded/not-deleted gate is **re-checked
   at mint time** (so a concurrent delete drops the node rather than leaking a stale signed URL).
   Unresolved / foreign-event media → **node dropped**. Event image via `events.image_file_id`.
   **Storage keys never appear in the model.**
8. **Re-validate at render:** run `validateTemplateContent` against `briefing_page` before building the
   model; invalid content → `UNAVAILABLE` + admin-alert (task 09), never render.
9. **Safe output:** the model is structured JSON (typed nodes, plain text, a closed mark enum); hrefs
   pass `isSafeHref` at persist **and** are re-checked at render. **No raw HTML** in the pipeline; the
   client renders typed nodes only (**no `dangerouslySetInnerHTML`**).

## Out of scope

- The two design-featured smart-block models' shapes + visuals (task 05 defines
  `AttendeeDetailsBlock` / `AssignedItemsBlock`; this task expands them via the registry).
- Transport / headers / buckets (task 03) and the public app (tasks 06/07).
- Order/partner data, downloadable-item issuing, segment/assignment resolution (0038/0039).

## Implementation notes

- Walk the typed `TemplateDocument` exactly as `content-validation.ts` walks it — same node kinds,
  same allow-lists — so the renderer can never emit something the validator would reject.
- Keep `resolveBriefingTemplateForAttendee` a pure seam with a small, testable signature; everything
  downstream consumes its result. Do not read `briefing_template_id` anywhere else.
- The `NO_TEMPLATE` result drives `state: 'no_template'` in task 03; `UNAVAILABLE_LOGGED` drives a
  generic `unavailable` **plus** a task-09 admin-alert carrying only non-secret ids
  (`templateId`/`attendeeId`/`eventId`).
- Resolve everything **server-side**: the model that crosses the wire has no unresolved variables, no
  hidden branches, media as `{ url, expiresAt }`, and dynamic blocks already expanded.

## Acceptance criteria

- [ ] Template selection happens **only** through `resolveBriefingTemplateForAttendee`; no other code
      reads `guestlists.briefing_template_id`. Backend uses `active|archived` (no `draft`).
- [ ] The seam returns `NO_TEMPLATE` (→ "not published yet") when unset, and `UNAVAILABLE_LOGGED` for
      missing/deleted/archived/wrong-type/cross-event templates (never renders them).
- [ ] The `BriefingData` bag loads only catalog-allowed sources; **no order/partner data** is loaded.
- [ ] Variables resolve only from the `briefing_page` allow-list; off-catalog and missing → empty
      string (no error). Conditional hidden branches are **absent** from the response payload.
- [ ] Dynamic blocks expand read-only; media resolves to time-bounded URLs scoped to the template's
      event (gate re-checked at mint); foreign-event/unresolved media is dropped; storage keys never
      appear in the model.
- [ ] `validateTemplateContent` re-runs at render; invalid content → unavailable + admin-alert, never
      rendered.
- [ ] The render model is typed JSON with safe hrefs; no raw HTML; client needs no
      `dangerouslySetInnerHTML`.

## Tests

- **Unit (`*.test.ts`):** seam returns (no-template / unavailable / ok); variable allow/deny +
  missing→empty; conditional `ALL`/`ANY` + hidden-branch omission + stale-id→false; media kind/event/
  uploaded gating + drop-on-foreign-event; resolved-model shape asserts no unresolved refs, no storage
  keys, **no order/partner data**.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** end-to-end resolve+render for an
  Approved attendee; archived/deleted/wrong-type/cross-event template → unavailable; media URL minted +
  re-gated; isolation (only this attendee's data appears).

## Dependencies & order

- **Depends on:** 02 (attendee context). **Blocks:** 03 (`ok` model), 05 (block expansion), 08
  (internal preview reuses this path). Can land in parallel with 03.
