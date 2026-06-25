# 02. Data model and token issuance

## Objective

Add the on-attendee briefing access columns and the code issuance / rotation machinery: generate a
per-attendee briefing code at attendee creation, store only its hash, return the raw link **exactly
once**, and support generate (for existing attendees) and rotate. Update the 0029 negative-schema
guard to match the now-present columns/SDL.

## Source files & docs

- [`packages/auth/src/hashing/invitation-token.ts`](../../../packages/auth/src/hashing/invitation-token.ts)
  — **reuse** `generateInvitationToken()` (18 random bytes → 24 base64url chars),
  `hashInvitationToken(raw, secret)` (HMAC-SHA256 truncated to first 24 base64url chars),
  `isInvitationTokenFormat(raw)` (`/^[A-Za-z0-9_-]{24}$/`).
- [`apps/api/src/modules/invitations/queries/invitation-by-token.ts`](../../../apps/api/src/modules/invitations/queries/invitation-by-token.ts)
  — the hash-lookup pattern (`findByTokenHash`) to mirror.
- Attendees schema + repo: `packages/database/src/schema/` (attendees table) and
  `packages/database/src/repositories/` (attendees repo). Attendee create path:
  `apps/api/src/modules/attendees/mutations/` + `apps/api/src/modules/attendees/resolvers.ts`.
- **Negative-schema guard to update:**
  [`apps/api/src/modules/attendees/attendees-schema.integration.test.ts`](../../../apps/api/src/modules/attendees/attendees-schema.integration.test.ts).
- Spec §"Data Model Changes", §"API or Handler Changes" (1, 2), §"Token/Code Handling",
  §"State Transitions".

## Scope

1. **Attendee columns (additive)** on the `attendees` table:
   - `briefing_token_hash varchar(24)` **nullable** + **unique partial index**
     `where briefing_token_hash is not null and deleted_at is null`.
   - `briefing_last_opened_at timestamptz` nullable.
   - `briefing_open_count integer not null default 0`.
2. **Repository methods** on the attendees repo:
   - `findByBriefingTokenHash(hash)` — single row by hash (uses the unique index).
   - `touchBriefingOpened(id)` — set `briefing_last_opened_at = now()` and increment
     `briefing_open_count` on every open (activity debounce handled in task 09, not here).
   - issuance/rotation update(s): set `briefing_token_hash` (and clear/replace on rotate).
3. **Issuance at attendee create** (extend the 0029 create path): generate a code, store the hash,
   and surface the **raw link once** in the create result (option a) — or, per task 01's final call,
   defer surfacing to "Generate link" (option b). The hash is stored at create **regardless of whether
   the guestlist has a template** (inert until a template exists). **Existing attendees are not
   backfilled.**
4. **`generateBriefingLink(attendeeId)` / `rotateBriefingCode(attendeeId)`** issuance helpers
   (repo/service level here; the GraphQL mutations + permission checks live in task 08): issue (when
   `briefing_token_hash` is null) or rotate (replace the hash; prior links die). Rotation is a
   **single-column atomic update** (last-writer-wins). On the astronomically-unlikely unique-index
   collision, **retry** generation (never silently overwrite).
5. **Update the 0029 negative-schema guard** (see Implementation notes for exact edits).

## Out of scope

- The public read endpoint and `resolveBriefingContext` (task 03).
- Template resolution / rendering (task 04).
- GraphQL mutation wiring + permissions for generate/rotate (task 08).
- Activity logging / debounce (task 09).
- `assigned_items.download_file_id`, `issue_source='briefing_page_download'`, or any order linkage
  columns — **not added** (reserved by 0035/0039).

## Implementation notes

- **Hash, not raw.** Persist only `hashInvitationToken(raw, env.TOKEN_SECRET)`. The raw 24-char code is
  returned once and never stored or logged. `briefing_token_hash` is **`varchar(24)`** holding the
  **first 24 base64url chars of the HMAC** — this is intentional and matches invitations. **Do not
  "fix" it to a full-length hash column** unless the spec changes.
- **Migrations are write-fenced** (repo guardrail): generate the column adds + the **partial unique
  index** with `drizzle-kit generate --custom`; the **SQL body must be authored by the user**, not the
  agent. The agent prepares the schema change + the drizzle model; the user supplies the migration SQL.
  `db:check` is chain-only — it will not catch live drift, so verify the generated migration applies on
  a fresh DB.
- **Negative-schema guard edits** (`attendees-schema.integration.test.ts`):
  - In `"attendees table has no briefing or order-linkage columns"`: **remove** `briefing_token_hash`,
    `briefing_last_opened_at`, `briefing_open_count` from the `forbidden` loop and add a positive
    assertion that all three are now **present**; **keep `order_id` forbidden**.
  - In `"the attendee SDL exposes no briefing/token output field"`: this currently asserts the SDL
    matches none of `briefingToken|briefingHash|briefingLastOpened|briefingOpenCount|briefingCode|downloadFile`
    and `not.toContain("token")`. If task 08's SDL adds read fields (e.g. `briefingLastOpenedAt`,
    `briefingOpenCount`, a "link active / not published" status) and generate/rotate mutations, **narrow
    these assertions surgically** to the exact new fields/mutations — do **not** broaden them away. The
    raw code / hash must remain absent from the SDL. (Coordinate the exact field names with task 08; the
    rename/relax here must keep `downloadFile`, `order`, and `requestItem` forbidden.)
  - Keep the `assigned_items` test unchanged: `download_file_id` and `order_id` stay forbidden.
- Mirror `invitation-by-token.ts` for the lookup ergonomics (format-check before hashing happens in
  task 03's resolver, not here).

## Acceptance criteria

- [ ] `attendees` has `briefing_token_hash varchar(24)` (nullable) + unique partial index
      `where briefing_token_hash is not null and deleted_at is null`, `briefing_last_opened_at`
      (nullable), `briefing_open_count int not null default 0`.
- [ ] At attendee create, a code is generated and its hash stored; the raw link is returned **exactly
      once** (option a) or surfaced on first "Generate link" (option b per task 01) — never re-readable.
- [ ] Existing attendees are **not** backfilled; `briefing_token_hash` stays null until "Generate link".
- [ ] Generate issues when null; rotate atomically replaces the hash so prior links die; unique-index
      collisions retry rather than overwrite.
- [ ] `findByBriefingTokenHash` and `touchBriefingOpened` exist on the attendees repo;
      `touchBriefingOpened` updates `briefing_last_opened_at` + `briefing_open_count`.
- [ ] The migration is a custom (user-authored-SQL) drizzle migration; it applies cleanly on a fresh DB.
- [ ] The 0029 negative-schema guard is updated: the three briefing columns assert **present**;
      `order_id`, `download_file_id`, raw code/hash/`requestItem` remain forbidden.

## Tests

- **Unit (`*.test.ts`):** code generation format (`isInvitationTokenFormat`), hash determinism +
  truncation length (24), rotate produces a different hash and invalidates the old, collision-retry
  path.
- **Integration (`*.integration.test.ts`, `TEST_DATABASE_URL`):** create → hash stored + raw returned
  once; second read of the raw is impossible; existing attendee → no hash until generate; rotate →
  old hash no longer resolves, new hash resolves; unique partial index rejects a duplicate hash insert.
- **Updated guard:** `attendees-schema.integration.test.ts` passes with the three columns present and
  the order/download columns still absent.

## Dependencies & order

- **Depends on:** 01 (gate). **Blocks:** 03, 04, 08, 09. Land before the access/render tasks.
