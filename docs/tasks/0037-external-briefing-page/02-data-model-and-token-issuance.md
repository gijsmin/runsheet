# 02. Data model and access-key issuance

## Objective

Add the on-attendee external-access columns and the access-key issuance / regeneration machinery:
generate a per-attendee **external access key** at attendee creation, **store the key directly** (a
bearer secret — not a hash), surface the briefing link on generate/regenerate, and support generate
(for existing attendees) and regenerate. Update the 0029 negative-schema guard to match the
now-present columns/SDL.

## Source files & docs

- **New `@runsheet/auth` access-key helper** (do **not** reuse the base64url invitation-token hashing
  module; there is no hash here). Add a small module — e.g. `generateAccessKey()` (CSPRNG → 24
  `[A-Za-z0-9]` chars) and `isAccessKeyFormat(raw)` (`/^[A-Za-z0-9]{24}$/`). Generate with
  cryptographically secure randomness (rejection-sample `crypto.randomBytes` over the 62-char alphabet
  to avoid modulo bias). Place it outside `src/hashing/` (no hashing is involved).
- [`apps/api/src/modules/invitations/queries/invitation-by-token.ts`](../../../apps/api/src/modules/invitations/queries/invitation-by-token.ts)
  — mirror only the **enumeration-safe lookup shape** (single row, generic miss); the lookup here is a
  **direct** indexed read by `access_key` (no hashing, no secret).
- Attendees schema + repo: `packages/database/src/schema/` (attendees table) and
  `packages/database/src/repositories/` (attendees repo). Attendee create path:
  `apps/api/src/modules/attendees/mutations/` + `apps/api/src/modules/attendees/resolvers.ts`.
- **Negative-schema guard to update:**
  [`apps/api/src/modules/attendees/attendees-schema.integration.test.ts`](../../../apps/api/src/modules/attendees/attendees-schema.integration.test.ts).
- Spec §"Data Model Changes", §"API or Handler Changes" (1, 2), §"Access Key Handling",
  §"State Transitions".

## Scope

1. **Attendee columns (additive)** on the `attendees` table:
   - `access_key varchar(24)` **not null**, allocated by a CSPRNG column default
     (`$defaultFn(generateAccessKey)`) at insert, + **unique partial index**
     `where deleted_at is null` (the column is non-null, so the live-row filter alone suffices).
   - `accessed_at timestamptz` nullable.
   - `access_count integer not null default 0`.
2. **Repository methods** on the attendees repo:
   - `findByAccessKey(key)` — single row by the access key (uses the unique index; direct lookup).
   - `touchExternalAccess(id)` — set `accessed_at = now()` and increment
     `access_count` on every open (activity debounce handled in task 09, not here).
   - regeneration update: replace `access_key` (rotate) via `setAccessKey`.
3. **Issuance at attendee create** (extend the 0029 create path): the access key is allocated by the
   schema CSPRNG default for **every** attendee, **regardless of whether the guestlist has a template**
   (inert until a template exists). The create mutation wraps its transaction in a bounded retry that
   regenerates on the ≈2^-143 access-key unique collision (constraint-scoped). There is **no
   generate-on-demand and no backfill** — the key always exists. Surfacing the link in the create
   result is a later dashboard concern (task 08).
4. **`regenerateAttendeeAccessKey(attendeeId)`** issuance helper + the create-time
   `createWithUniqueAccessKey` retry wrapper (service level here; the GraphQL mutations + permission
   checks live in task 08): regenerate (replace the key; prior links die). Regeneration is a
   **single-column atomic update** (last-writer-wins). On the astronomically-unlikely unique-index
   collision, **retry** generation (never silently overwrite).
5. **Update the 0029 negative-schema guard** (see Implementation notes for exact edits).

## Out of scope

- The public read endpoint and `resolveBriefingContext` (task 03).
- Template resolution / rendering (task 04).
- GraphQL mutation wiring + permissions for generate/regenerate (task 08).
- Activity logging / debounce (task 09).
- `assigned_items.download_file_id`, `issue_source='briefing_page_download'`, or any order linkage
  columns — **not added** (reserved by 0035/0039).

## Implementation notes

- **Store the key directly — it is a bearer secret, not a hash.** Persist the raw 24-char access key in
  `access_key`. Because it is stored directly, treat it like a secret: **do not log the full key**
  (best effort — redact the request-body `key` by default; app logs use a non-secret diagnostic
  reference per spec §Logging and Caching Stance), never surface it in dashboard lists/exports; it is
  returned only when generating/regenerating a link. `access_key`
  is **`varchar(24)`** because the key is exactly 24 `[A-Za-z0-9]` chars — **do not widen it**, and do
  **not** reintroduce a hash/HMAC (`TOKEN_SECRET` is not used for access keys). Storing only a hash
  instead would be a separate, explicit future decision.
- **Migrations are write-fenced** (repo guardrail): generate the column adds + the **partial unique
  index** with `drizzle-kit generate --custom`; the **SQL body must be authored by the user**, not the
  agent. The agent prepares the schema change + the drizzle model; the user supplies the migration SQL.
  `db:check` is chain-only — it will not catch live drift, so verify the generated migration applies on
  a fresh DB.
- **Negative-schema guard edits** (`attendees-schema.integration.test.ts`):
  - In `"attendees table has no briefing or order-linkage columns"`: **remove** `access_key`,
    `accessed_at`, `access_count` from the `forbidden` loop and add a positive assertion that all three
    are now **present**; **keep `order_id` forbidden**.
  - In `"the attendee SDL exposes no briefing/token output field"`: this currently asserts the SDL
    matches none of `briefingToken|briefingHash|briefingLastOpened|briefingOpenCount|briefingCode|downloadFile`
    and `not.toContain("token")`. The **access key must never be exposed in the SDL** (no
    `accessKey`/`access_key` output field anywhere). If task 08's SDL adds read fields (e.g.
    `accessedAt`, `accessCount`, a "link active / not published" status) and generate/regenerate
    mutations, **narrow these assertions surgically** to the exact new fields/mutations — do **not**
    broaden them away, and add an explicit assertion that no `accessKey` field exists. (Coordinate the
    exact field names with task 08; the rename/relax here must keep `downloadFile`, `order`, and
    `requestItem` forbidden.)
  - Keep the `assigned_items` test unchanged: `download_file_id` and `order_id` stay forbidden.
- Mirror `invitation-by-token.ts` for the enumeration-safe lookup ergonomics only (the format-check
  `isAccessKeyFormat` before the DB read happens in task 03's resolver, not here).

## Acceptance criteria

- [ ] `attendees` has `access_key varchar(24)` **not null** (CSPRNG `$defaultFn` at insert) + unique
      partial index `where deleted_at is null`, `accessed_at` (nullable),
      `access_count int not null default 0`.
- [ ] **Every** attendee is created with a non-null `access_key`, **stored directly** (create/seed/test
      paths all populate it via the column default). The key is treated as a bearer secret (full key not
      logged — body `key` redacted; never in lists/exports).
- [ ] No generate-on-demand and no backfill path; the create mutation retries the whole insert on the
      access-key unique collision (constraint-scoped), and regenerate atomically replaces the key so
      prior links die.
- [ ] `findByAccessKey` and `touchExternalAccess` exist on the attendees repo;
      `touchExternalAccess` updates `accessed_at` + `access_count`.
- [ ] The baseline migration creates `access_key varchar(24) not null`; a fresh `migrate()` applies cleanly.
- [ ] The 0029 negative-schema guard is updated: the three external-access columns assert **present**;
      `order_id`, `download_file_id`, the access key in the SDL, and `requestItem` remain forbidden.

## Tests

- **Unit (`*.test.ts`):** key generation format (`isAccessKeyFormat`, `/^[A-Za-z0-9]{24}$/`), CSPRNG
  uniqueness/distribution sanity, regenerate produces a different key and invalidates the old,
  collision-retry path.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** create → key stored + link surfaced;
  existing attendee → no key until generate; regenerate → old key no longer resolves, new key resolves;
  unique partial index rejects a duplicate access-key insert; the access key never appears in any log
  line emitted by the create/generate/regenerate path.
- **Updated guard:** `attendees-schema.integration.test.ts` passes with the three columns present and
  the order/download columns (and the access key in the SDL) still absent.

## Dependencies & order

- **Depends on:** 01 (gate). **Blocks:** 03, 04, 08, 09. Land before the access/render tasks.
