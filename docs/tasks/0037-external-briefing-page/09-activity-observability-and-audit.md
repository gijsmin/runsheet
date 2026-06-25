# 09. Activity, observability, and audit

## Objective

Record briefing activity safely and observe misconfiguration without ever leaking secrets: a
**debounced** `attendee.briefing_opened` event on successful render, `attendee.briefing_code_rotated`
on rotation, strict metadata/log redaction, and admin-alerts confined to misconfiguration paths.

## Source files & docs

- [`docs/domains/activity.md`](../../domains/activity.md) — actor types (`user`, `system` only in MVP),
  record fields, **metadata redaction policy** (never raw codes/hashes/tokens), event-name conventions.
- Activity write path: `apps/api/src/core/activity/` + module activity files
  (`apps/api/src/modules/attendees/activity.ts`, `apps/api/src/modules/files/activity.ts`) for the
  existing pattern; the metadata denylist already rejects `/token/i`, `/hash/i`, `/url$/i`,
  `/storage_key/i`.
- Render path + fallbacks: `apps/api/src/modules/briefing/render/` (task 04), endpoint (task 03),
  rotation helper (task 02 / mutation task 08). `touchBriefingOpened` (task 02).
- Spec §"Activity Log", §"Fallback / Failure Behavior" ("admin-alert" definition), §"Security & Privacy".

## Scope

1. **`attendee.briefing_opened`** — on a **successful** render:
   - actor `system` + actor label = the attendee **display ID** (no new actor enum value);
   - target = `attendee`; **metadata `{ guestlist_id, template_id }` only**;
   - **debounced**: at most **one** event per attendee per **30-minute window** (keyed off
     `briefing_last_opened_at`) so refetches/polling don't spam the feed;
   - `briefing_last_opened_at` / `briefing_open_count` still update on **every** open (task 02's
     `touchBriefingOpened`) — the debounce applies only to the activity event, not the counters.
2. **`attendee.briefing_code_rotated`** — on rotation (task 08 mutation): actor = `user`; metadata `{}`.
3. **Redaction (hard rule):** never put the raw code, token hash, briefing URL, signed media URLs, or
   attendee PII in metadata, logs, or exports. Rely on + extend the existing denylist
   (`/token/i`, `/hash/i`, `/url$/i`, `/storage_key/i`). Access-denied is **not** recorded in MVP (no
   canonical string).
4. **Admin-alert definition + routing:** an admin-alert is a server-side `error`/`warn` log on a
   **misconfiguration** path only — linked template archived/deleted/invalid content, or
   `TOKEN_SECRET`/HMAC failure — carrying only non-secret ids (`templateId` / `attendeeId` / `eventId`).
   It is routed to the existing observability/alerting channel and is **never** reachable from the
   generic-unavailable enumeration path (bad/unknown/rotated code), so probing rotated codes cannot
   trigger alerts. No raw code/hash/URL is ever included.
5. **Observability counters (no PII):** debug counters for "required variable missing" and "media
   unresolved/foreign-event" (the latter logs only the `file_id`), per the failure matrix.

## Out of scope

- Adding an `attendee` actor type to the activity enum (deferred — OQ-G keeps `system`).
- The endpoint transport / buckets (task 03) and the render pipeline (task 04) — this task adds the
  activity + alert hooks onto them.
- Recording opens in any external-facing surface.

## Implementation notes

- **Debounce key.** Compare against `briefing_last_opened_at` *before* `touchBriefingOpened` updates it
  within the same open, or track the last-logged timestamp separately, so the 30-minute window is
  measured correctly. The counters increment every open regardless.
- **Alert isolation is a security property.** Wire admin-alerts only inside the misconfiguration
  branches of the render/seam path (`UNAVAILABLE_LOGGED`, invalid content, secret/HMAC failure). The
  enumeration branch (bad code, pending/declined, deleted/archived/deactivated) must emit no alert —
  only an invalid-bucket/debug counter.
- Keep metadata minimal and id-only; lean on the denylist as a backstop, not the primary guard.

## Acceptance criteria

- [ ] A successful open records a **debounced** `attendee.briefing_opened` (≤1 per attendee per 30-min
      window) with actor `system` + display-ID label and metadata `{guestlist_id, template_id}` only;
      `briefing_last_opened_at` / `briefing_open_count` update on **every** open.
- [ ] Rotation records `attendee.briefing_code_rotated` (actor `user`, metadata `{}`).
- [ ] No raw code, hash, briefing URL, signed media URL, or PII appears in any metadata, log, or
      export; the denylist covers `/token/i`, `/hash/i`, `/url$/i`, `/storage_key/i`.
- [ ] Admin-alerts fire **only** on misconfiguration paths (archived/deleted/invalid template;
      secret/HMAC failure) with id-only payloads, and are **never** reachable from the enumeration path.
- [ ] Access-denied is not recorded; missing-variable/media-unresolved emit PII-free debug counters.

## Tests

- **Unit (`*.test.ts`):** debounce window logic (two opens <30 min → one event; >30 min → two);
  metadata builder strips/omits secrets; admin-alert payload is id-only.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** open → one debounced event + counters
  increment; rotation → rotated event; probing a rotated/bad code → no admin-alert; an archived linked
  template → unavailable **+** admin-alert; log capture asserts no code/hash/URL/PII.

## Dependencies & order

- **Depends on:** 03 (endpoint), 04 (render/seam + fallbacks), 02 (counters), 08 (rotation mutation).
  **Blocks:** 10 (acceptance).
