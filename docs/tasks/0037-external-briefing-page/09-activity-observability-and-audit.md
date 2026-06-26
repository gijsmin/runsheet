# 09. Activity, observability, and audit

## Objective

Record briefing activity safely and observe misconfiguration without ever leaking secrets: a
**debounced** `attendee.briefing_opened` event on successful render, `attendee.access_key_regenerated`
on regeneration, strict metadata/log redaction, and admin-alerts confined to misconfiguration paths.

## Source files & docs

- [`docs/domains/activity.md`](../../domains/activity.md) — actor types (`user`, `system` only in MVP),
  record fields, **metadata redaction policy** (never access keys, raw tokens, URLs, storage keys), event-name conventions.
- Activity write path: `apps/api/src/core/activity/` + module activity files
  (`apps/api/src/modules/attendees/activity.ts`, `apps/api/src/modules/files/activity.ts`) for the
  existing pattern; the metadata denylist already rejects `/token/i`, `/hash/i`, `/url$/i`,
  `/storage_key/i`.
- Render path + fallbacks: `apps/api/src/modules/briefing/render/` (task 04), endpoint (task 03),
  regeneration helper (task 02 / mutation task 08). `touchExternalAccess` (task 02).
- Spec §"Activity Log", §"Fallback / Failure Behavior" ("admin-alert" definition), §"Security & Privacy".

## Scope

1. **`attendee.briefing_opened`** — on a **successful** render:
   - actor `system` + actor label = the attendee **display ID** (no new actor enum value);
   - target = `attendee`; **metadata `{ guestlist_id, template_id }` only**;
   - **debounced**: at most **one** event per attendee per **30-minute window** (keyed off
     `accessed_at`) so refetches/polling don't spam the feed;
   - `accessed_at` / `access_count` still update on **every** open (task 02's
     `touchExternalAccess`) — the debounce applies only to the activity event, not the counters.
2. **`attendee.access_key_regenerated`** — on regeneration (task 08 mutation): actor = `user`; metadata `{}`.
3. **Redaction (hard rule for metadata/activity/exports; best-effort for app logs):** never put the
   access key, briefing URL, signed media URLs, or attendee PII in **metadata, activity, or exports**.
   In **application logs**, redact the request-body `key` by default and log a non-secret diagnostic
   reference (`attendeeId`/fingerprint) instead of the key; the clean `/b/{accessKey}` URL appearing in
   edge/CDN/low-level access logs is accepted (spec §Logging and Caching Stance). Rely on + extend the
   existing denylist (which already rejects `/token/i`, `/hash/i`, `/url$/i`, `/storage_key/i`) to also
   reject the access-key field (`access_key`/`key`). Access-denied is **not** recorded in MVP (no
   canonical string).
4. **Admin-alert definition + routing:** an admin-alert is a server-side `error`/`warn` log on a
   **misconfiguration / internal-error** path only — linked template archived/deleted/invalid content,
   or a key-generation / unhandled internal failure — carrying only non-secret ids (`templateId` /
   `attendeeId` / `eventId`). It is routed to the existing observability/alerting channel and is
   **never** reachable from the generic-unavailable enumeration path (bad/unknown/regenerated key), so
   probing regenerated keys cannot trigger alerts. No access key/URL is ever included.
5. **Observability counters (no PII):** debug counters for "required variable missing" and "media
   unresolved/foreign-event" (the latter logs only the `file_id`), per the failure matrix.

## Out of scope

- Adding an `attendee` actor type to the activity enum (deferred — OQ-G keeps `system`).
- The endpoint transport / buckets (task 03) and the render pipeline (task 04) — this task adds the
  activity + alert hooks onto them.
- Recording opens in any external-facing surface.

## Implementation notes

- **Debounce key.** Compare against `accessed_at` *before* `touchExternalAccess` updates it
  within the same open, or track the last-logged timestamp separately, so the 30-minute window is
  measured correctly. The counters increment every open regardless.
- **Alert isolation is a security property.** Wire admin-alerts only inside the misconfiguration
  branches of the render/seam path (`UNAVAILABLE_LOGGED`, invalid content, key-generation/internal
  failure). The enumeration branch (bad key, pending/declined, deleted/archived/deactivated) must emit
  no alert — only an invalid-bucket/debug counter.
- Keep metadata minimal and id-only; lean on the denylist as a backstop, not the primary guard.

## Acceptance criteria

- [ ] A successful open records a **debounced** `attendee.briefing_opened` (≤1 per attendee per 30-min
      window) with actor `system` + display-ID label and metadata `{guestlist_id, template_id}` only;
      `accessed_at` / `access_count` update on **every** open.
- [ ] Regeneration records `attendee.access_key_regenerated` (actor `user`, metadata `{}`).
- [ ] No access key, briefing URL, signed media URL, or PII appears in any **metadata, activity, or
      export**; in app logs the body `key` is redacted by default and a diagnostic reference is used
      instead of the key; the denylist covers `/token/i`, `/hash/i`, `/url$/i`, `/storage_key/i` and the
      access-key field.
- [ ] Admin-alerts fire **only** on misconfiguration/internal-error paths (archived/deleted/invalid
      template; key-generation/internal failure) with id-only payloads, and are **never** reachable from
      the enumeration path.
- [ ] Access-denied is not recorded; missing-variable/media-unresolved emit PII-free debug counters.

## Tests

- **Unit (`*.test.ts`):** debounce window logic (two opens <30 min → one event; >30 min → two);
  metadata builder strips/omits secrets; admin-alert payload is id-only.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** open → one debounced event + counters
  increment; regeneration → regenerated event; probing a regenerated/bad key → no admin-alert; an
  archived linked template → unavailable **+** admin-alert; log capture asserts the full key is not in
  app logs (body `key` redacted, diagnostic ref used) and no PII in activity metadata.

## Dependencies & order

- **Depends on:** 03 (endpoint), 04 (render/seam + fallbacks), 02 (counters), 08 (regeneration mutation).
  **Blocks:** 10 (acceptance).
