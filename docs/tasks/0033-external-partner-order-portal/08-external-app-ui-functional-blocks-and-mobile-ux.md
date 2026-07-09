# 08. External app UI, functional blocks, and mobile UX

## Objective

Build the portal client in `apps/external`: the `/o/{accessKey}` route, in-memory key handling,
rendering of the resolved template (display nodes via the shared renderer; the six functional blocks
hydrated as real interactive components fed by the view model and the portal endpoints), and every
portal state — mobile-first, `@runsheet/ui` primitives, no dashboard chrome/auth/urql.

## Source files & docs

- Spec §Transport and Endpoints (route + key handling), §Rendering, §Portal UI / UX (authoritative
  surface list), D3.
- [`apps/external/src/routes/b.$accessKey.tsx`](../../../apps/external/src/routes/b.$accessKey.tsx)
  — the shipped external route pattern to mirror (`o.$accessKey.tsx`); the `/o` prefix is reserved.
- `@runsheet/template-renderer/react` — display-node rendering, consumed as-is.
- Tasks 02/04 (states + view model + placeholders), 05/06/07 (the endpoints these components call).

## Scope

1. **Route `o.$accessKey.tsx`:** captures the key from the document URL, keeps it **in memory**,
   calls the endpoints with the key in the POST body. Per the shipped 0037 stance, the clean
   `/o/{key}` URL remaining in browser history/edge logs is the accepted cost;
   `<meta name="referrer" content="no-referrer">` + `noindex` apply app-wide (verify the app-shell
   already sets them; extend if the order route needs its own document handling).
2. **Rendered page = the template:** display nodes through the shared renderer; functional
   placeholders mapped to portal components:
   - `order_header` — partner name, `ORD-N`, event, deadline, status, organizer instructions (the
     header always names partner/event/order — forwarded links are expected, so a colleague opening
     the link knows what this is; no identity prompt).
   - `order_change_requests` — current change-request message + anchors to rows needing fixes.
   - `order_attendee_overview` — crew list with per-row status chips (*Not submitted yet / Pending /
     Approved / Needs changes* — declined with the reviewer note — */ Removed*) and edit/remove
     affordances per row editability.
   - `order_attendee_entry` — add/edit form: guestlist picker (hidden when only one allowed),
     portal-editable fields by type, event-date selection per 0036 rules, "save & add another"
     repeat flow; every save persists immediately.
   - `order_item_requests` — two labeled groups (*Per-person items* per attendee; *Company / event
     services & logistics* against the order) with remaining counters inline; exhausted allocations
     disable input.
   - `order_submit` — submit/resubmit with the structured validation summary (per-row anchors),
     read-only reasons, submitted state.
3. **States:** loading; generic unavailable (invalid key — same page for revoked portals, by API
   design); honest state pages (closed / declined / approved read-only / deadline passed);
   rate-limited; template-fallback (renders normally — **no partner-facing warning**); validation
   errors inline + summarized.
4. **Read-only honesty:** approved/declined/deadline-passed orders show their banner and rows
   read-only rather than hiding sections; editing an approved row (post-reopen) surfaces the explicit
   "will be re-reviewed" hint from the API response.
5. **Mobile-first:** 320–414px primary; long-crew entry ergonomics (80 guards on a phone);
   `@runsheet/ui` primitives only; i18n keys + design tokens; no dashboard imports.

## Out of scope

- Any endpoint/validation logic (05/06/07 — this task renders their responses and errors).
- State classification and editability rules (02 — client flags are display-only convenience).
- Template authoring/preview (0032 tasks 07/09); partner-facing fallback warnings (deliberately
  none).
- Offline queueing, CSV import, multi-language (future by spec).

## Implementation notes

- The key lives in component/module memory only — never localStorage/sessionStorage/IndexedDB, never
  analytics or error-report payloads (09 asserts; this task must not introduce any such sink).
- Hydration mapping is a typed placeholder→component table — unknown placeholder kinds render
  nothing (fail-safe) and log a client warn without order data.
- Live data (rows, counters, statuses) always comes from the view model responses; template content
  is layout only.
- After every successful write, re-render from the response's fresh view-model fragment (or refetch
  resolve) so counters/chips/editability stay server-truthful.

## Acceptance criteria

- [ ] Route captures the key, keeps it in memory, and every API call carries it in the body; no
      storage/analytics sink contains it.
- [ ] All six blocks hydrate in template order and function end-to-end against 05/06/07 (add/edit/
      remove attendee; set quantities in both groups; submit with success and with a validation
      summary).
- [ ] Every state in Scope 3 renders honestly, including fallback-without-warning and the
      generic-unavailable page for revoked portals.
- [ ] Row chips + reviewer notes match server state after each operation; declined-row edits show the
      note clearing; approved-row edits (post-reopen) show the re-review hint.
- [ ] Deadline-passed and read-only banners block the entry/submit affordances client-side while the
      server remains the enforcer.
- [ ] Mobile layout usable at 320px (entry flow, tables, submit bar); all text via i18n keys; tokens
      only; no dashboard chrome/auth/urql imports.

## Tests

- **Frontend logic-only:** placeholder→component mapping (incl. unknown-kind fail-safe);
  submit-enablement reducer (editability + validation state); state-page selection from resolve
  responses.
- **Manual QA (with 10):** full persona walkthroughs on mobile + desktop; forwarded-link open;
  regenerated-key behavior (old tab → generic unavailable); throttled state.

## Dependencies & order

- **Depends on:** 03, 04, 05, 06, 07. **Blocks:** 09 (client-side leakage assertions), 10.

## Safety checks

- No dashboard session/auth code paths — the app stays non-credentialed.
- The key never appears in rendered DOM beyond the initial URL capture, never in client logs,
  storage, or telemetry.
- Client-side gating is convenience; every action's true gate is the server (02/05/06/07).
