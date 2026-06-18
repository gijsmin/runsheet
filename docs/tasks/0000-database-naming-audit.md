# Database Naming Audit

> Status: **audit / planning only**. No schema, code, or migration changes are part of this
> document. It is the implementation plan for any later rename work. `migrations/**` is
> write-fenced; every rename here requires an owner-reviewed migration (see Migration strategy).

## Executive summary

- Audited **36 tables**, **26 Postgres enum types** + **6 text-backed union value sets**, and all
  indexes / unique constraints / named FKs / check constraints across `packages/database/src` and
  their consumers in `packages/database/src/repositories` (37 repo files), `apps/api`, `apps/worker`,
  and `packages/*`.
- Overall the schema is **well named and consistent**. The clearest wins are a small set of
  **internal-only auth token columns** carrying redundant `requested_`/`_at_request_time` prefixes.
  These are confirmed absent from the GraphQL contract and the dashboard, so they are safe, low-risk renames.
- A second tier of **consistency** improvements exists (`used_at` vs `consumed_at`; three different
  "redacted last error" column names; a reused actor-type enum whose name fits only one use).
- A third tier is **cosmetic** (unique-index `_idx` vs `_unique`; `created_by` vs `created_by_user_id`).
  These are in scope per owner direction but are the **lowest value / highest churn** and should be done last or skipped.
- The actor **columns** on `check_ins` / `assigned_items` (`checked_in_by_actor_*`, `undone_by_actor_*`,
  `issued_by_actor_*`) are **deliberately verbose and should be kept** — the prefixes disambiguate two
  actor pairs on the same row and signal the polymorphic, FK-less design.

## Recommendation

Proceed in **risk-ordered batches**, smallest blast radius first:

1. **Batch 1 — Auth snapshot/audit columns** (6 columns, internal-only, low risk). **Do first.**
2. **Batch 2 — Token lifecycle consistency** (`password_resets.used_at` → `consumed_at`).
3. **Batch 3 — Redacted-error naming unification** (`email_outbox` column → `last_error_redacted`).
4. **Batch 4 — Shared actor-type enum rename** (`issued_by_actor_type` type → `actor_type`). Higher risk; owner-authored SQL.
5. **Batch 5 (cosmetic) — Unique-index suffix normalization.** Lowest value; do last or skip.
6. **Batch 6 (cosmetic) — `created_by`/`updated_by` → `*_user_id` alignment.** Lowest value; do last or skip.

Each batch is one PR with its own migration, lands code + migration together, and is internal-only
(no compatibility/dual-write window needed). **Do not** accept a Drizzle-generated DROP+ADD for any
rename — it destroys data. See Migration strategy.

## Inventory summary

| Surface | Count |
|---|---|
| Tables | 36 |
| Postgres enum types (`pgEnum`) | 26 |
| Text-backed union value sets (column + `CHECK`, not a PG enum) | 6 |
| Repository factory files | 37 |
| Rename candidates evaluated | 18 groups |
| → DO_RENAME | 6 groups |
| → CONSIDER | 6 groups |
| → KEEP (explicit) | 5 groups |
| → DEFER | 1 group |

## Table inventory

| Table (DB) | Schema file | Notable / audited columns |
|---|---|---|
| `workspaces` | `schema/workspaces.ts` | `start_of_week` (enum), `deactivated_by` |
| `users` | `schema/users.ts` | `language` (enum), `email_verified_at` |
| `workspace_memberships` | `schema/workspace-memberships.ts` | `status` (enum), `invited_by`, `joined_at`, `removed_at` |
| `roles` | `schema/roles.ts` | `scope` (enum), `key`, `permissions` (jsonb), `is_system` |
| `workspace_invitations` | `schema/workspace-invitations.ts` | `token_hash`, `invited_by`, `accepted_by`, `event_grants` (jsonb) |
| `events` | `schema/events.ts` | `status` (enum), **`created_by` / `updated_by`** (no `_user_id`) |
| `event_dates` | `schema/event-dates.ts` | `starts_at`/`ends_at`, `is_show_day`, **`created_by`/`updated_by`** |
| `event_memberships` | `schema/event-memberships.ts` | named FK `event_memberships_membership_fk`, **`created_by`** |
| `guestlists` | `schema/guestlists.ts` | `status` (enum), `code_prefix`, `briefing_template_id` (reserved, public) |
| `custom_fields` | `schema/custom-fields.ts` | `type`/`status`/`activity_audit_visibility` (enums), `portal_editable` |
| `attendees` | `schema/attendees.ts` | `status`/`source` (enums), `display_number`, `created_by_user_id` |
| `attendee_dates` | `schema/attendee-dates.ts` | `event_date_id` (no cascade) |
| `attendee_remarks` | `schema/attendee-remarks.ts` | `body`, `created_by_user_id` |
| `attendee_custom_field_values` | `schema/attendee-custom-field-values.ts` | named FK `..._custom_field_fk`, `value` (jsonb) |
| `related_attendees` | `schema/related-attendees.ts` | `related_attendee_id`, `relation_type` |
| `items` | `schema/items.ts` | 5 enums, `applies_to_mode`, `assignment_scope`, `quantity_limit_mode` |
| `item_dates` | `schema/item-dates.ts` | join: `item_id` + `event_date_id` |
| `item_date_limits` | `schema/item-date-limits.ts` | `limit` |
| `item_guestlists` | `schema/item-guestlists.ts` | join: `item_id` + `guestlist_id` |
| `assigned_items` | `schema/assigned-items.ts` | **`issued_by_actor_type`/`issued_by_actor_id`**, **`issue_source`**, `issued_at`, `created_by_user_id` |
| `check_ins` | `schema/check-ins.ts` | **`checked_in_by_actor_*`**, **`undone_by_actor_*`**, `undone_at`; reuses `issued_by_actor_type` enum |
| `partners` | `schema/partners.ts` | `type`/`status` (enums), `email_domain` |
| `partner_contacts` | `schema/partner-contacts.ts` | `status` (enum), `is_primary`, denormalized `workspace_id` |
| `files` | `schema/files.ts` | `kind`/`status` (enums), `storage_*`, `uploaded_by`, `storage_deleted_at` |
| `auth_identities` | `schema/auth-identities.ts` | `provider`, `provider_account_id`, `password_hash` |
| `auth_sessions` | `schema/auth-sessions.ts` | **`ip_address`, `user_agent`** (house convention reference), `refresh_token_hash` |
| `email_verifications` | `schema/email-verifications.ts` | **`email_at_request_time`, `requested_ip`, `requested_user_agent`**, `consumed_at`, `superseded_at` |
| `password_resets` | `schema/password-resets.ts` | **`requested_ip`**, **`used_at`**, `superseded_at` (no email snapshot) |
| `email_change_requests` | `schema/email-change-requests.ts` | `old_email`, `new_email` (public), **`requested_ip`, `requested_user_agent`**, `consumed_at`, `cancelled_at` |
| `oauth_states` | `schema/oauth-states.ts` | `state_hash`, `nonce_hash`, `intent`, `consumed_at`, `invitation_token_hash` |
| `email_preferences` | `schema/email-preferences.ts` | composite PK (`user_id`,`email_type`) |
| `email_outbox` | `schema/email-outbox.ts` | `status`/`provider` (enums), **`last_error_message_redacted`**, `recipient_hash`, `dedupe_key`, `template_key`, `body_purge_at`/`body_purged_at` |
| `activity_log` | `schema/activity-log.ts` | `actor_type` (text, public), `actor_user_id`, `actor_label`, `target_type`, `target_id`, `metadata` |
| `workspace_billing` | `schema/workspace-billing.ts` | PK `workspace_id`; `subscription_status`/`plan_key`/`billing_interval` (text+CHECK), `payment_method_last4`, `last_stripe_event_at` |
| `billing_action_outbox` | `schema/billing-action-outbox.ts` | `action_type`, **`last_error_redacted`**, `next_retry_at`, `status` (text+CHECK) |
| `stripe_events` | `schema/stripe-events.ts` | `stripe_event_id`, `event_type`, **`error_message_redacted`**, `processing_status` (text+CHECK) |

## Enum inventory

### Postgres enum types (`pgEnum`) — 26

| PG type | Values | Public in GraphQL? | Recommendation |
|---|---|---|---|
| `issued_by_actor_type` | user, system, partner_contact | No (internal) | **DO_RENAME → `actor_type`** (reused by check-in/undo; name fits one use) |
| `issue_source` | check_in, internal, portal_download, briefing_page_download | Yes (`AssignedItemIssueSource`, mapper-insulated) | KEEP |
| `attendee_status` | pending, approved, declined | Yes (mapper) | KEEP |
| `attendee_source` | internal, order_portal | Yes (mapper) | KEEP |
| `assigned_item_status` | pending, approved, declined, revoked | Yes (mapper) | KEEP |
| `event_status` | draft, active, archived | Yes (mapper) | KEEP |
| `guestlist_status` | active, archived | Yes (mapper) | KEEP |
| `custom_field_type` | text, long_text, email, phone, number, date, select, multi_select, checkbox | Yes (mapper) | KEEP |
| `custom_field_status` | active, archived | Yes (mapper) | KEEP |
| `custom_field_activity_audit_visibility` | none, field_only, field_and_values | Partial | KEEP (verbose but precise; audit-clarity) |
| `item_category` | access, voucher, logistics, equipment, merch, other | Yes (mapper) | KEEP |
| `item_applies_to_mode` | specific_dates, not_date_specific | Yes (mapper) | KEEP |
| `item_assignment_scope` | attendees, orders, attendees_and_orders, operational | Yes (mapper) | KEEP |
| `item_quantity_limit_mode` | unlimited, total, per_date | Yes (mapper) | KEEP |
| `item_status` | active, archived | Yes (mapper) | KEEP |
| `partner_type` | artist, agency, crew_company, supplier, sponsor, press, security, hospitality, volunteer_organization, other | Yes | KEEP |
| `partner_status` | active, archived | Yes | KEEP |
| `partner_contact_status` | active, archived | Yes | KEEP |
| `file_kind` | workspace_logo, event_image, user_avatar | Internal/derived | KEEP |
| `file_status` | pending, uploaded, failed | Internal | KEEP |
| `email_outbox_status` | queued, processing, sent, failed, cancelled | Internal | KEEP |
| `email_provider` | resend, capture | Internal (worker config contract) | KEEP |
| `role_scope` | workspace, event | Internal | KEEP |
| `workspace_membership_status` | active, removed | Internal | KEEP |
| `workspace_start_of_week` | sunday, monday | Yes | KEEP |
| `user_language` | en | Yes | KEEP |

### Text-backed union value sets (column is `text` + `CHECK`, not a PG enum) — 6

| Constant | Backs column | Values | Recommendation |
|---|---|---|---|
| `activityActorTypeValues` | `activity_log.actor_type` (text) | user, system | KEEP (note: TS-only validation; column is `text`, exposed as `String!`) |
| `billingPlanKeyValues` | `workspace_billing.plan_key` | free, pro, scale, enterprise | KEEP |
| `billingIntervalValues` | `workspace_billing.billing_interval` | monthly, yearly | KEEP |
| `billingSubscriptionStatusValues` | `workspace_billing.subscription_status` | free, trialing, active, past_due, canceled, unpaid, incomplete | KEEP (public, mapper-insulated) |
| `stripeEventProcessingStatusValues` | `stripe_events.processing_status` | pending, processed, failed | KEEP |
| `billingActionOutboxStatusValues` | `billing_action_outbox.status` | pending, processing, processed, failed, exhausted | KEEP |

## Rename candidates

| Current (DB) | Proposed (DB) | Classification | Risk | Reason |
|---|---|---|---|---|
| `email_verifications.email_at_request_time` | `email` | DO_RENAME | Low | Table context = verification; `_at_request_time` redundant. Internal-only. |
| `email_verifications.requested_ip` | `ip_address` | DO_RENAME | Low | All rows are requests; match `auth_sessions.ip_address`. |
| `email_verifications.requested_user_agent` | `user_agent` | DO_RENAME | Low | Matches `auth_sessions.user_agent` exactly. |
| `email_change_requests.requested_ip` | `ip_address` | DO_RENAME | Low | Same as above. |
| `email_change_requests.requested_user_agent` | `user_agent` | DO_RENAME | Low | Same as above. |
| `password_resets.requested_ip` | `ip_address` | DO_RENAME | Low | Same as above. |
| `password_resets.used_at` | `consumed_at` | DO_RENAME (Batch 2) | Med | Align with `email_verifications`/`email_change_requests`/`oauth_states` `consumed_at`. |
| `email_outbox.last_error_message_redacted` | `last_error_redacted` | DO_RENAME (Batch 3) | Med | Drop redundant `message`; align with `billing_action_outbox.last_error_redacted`; pairs with `last_error_code`. |
| enum `issued_by_actor_type` | `actor_type` | DO_RENAME (Batch 4) | Med-High | Reused by `check_ins` (check-in + undo); name fits one of three uses. |
| unique indexes ending `_idx` (24) | `…_unique` | CONSIDER (cosmetic) | Low/churn | Split convention (15 `_unique` vs 24 `_idx`). Pure cosmetics, no runtime benefit. |
| `events`/`event_dates`/`event_memberships` `created_by`/`updated_by` | `created_by_user_id`/`updated_by_user_id` | CONSIDER (cosmetic) | Med/churn | Minority spelling vs majority `_user_id`. Both already clear. |
| `stripe_events.error_message_redacted` | `last_error_redacted` | CONSIDER | Low | Align with Batch 3, but stripe has single-error (not retry-"last") semantics. |
| `assigned_items.issued_by_actor_type`/`_id` (columns) | `issuer_type`/`issuer_id` | CONSIDER (lean KEEP) | Low | Prefix parallels `issued_at`/`issue_source` and signals polymorphic actor. |
| `check_ins.undone_by_actor_*` | `undo_actor_*` | CONSIDER (lean KEEP) | Low | Parallel with `checked_in_by_actor_*`. |
| `partner_contacts_one_primary` (index) | `partner_contacts_one_primary_unique` | CONSIDER (cosmetic) | Low | Missing suffix vs siblings. |
| `password_resets` "email snapshot" | — | N/A (does not exist) | — | Brief listed `password_reset_requests.email_at_request_time`; the real table is `password_resets` and has **no** email column. |

## DO_RENAME candidates (detail)

### Batch 1 — Auth snapshot / audit columns (internal-only)

| # | Current DB | Proposed DB | Current TS | Proposed TS | Table / file |
|---|---|---|---|---|---|
| 1 | `email_at_request_time` | `email` | `emailAtRequestTime` | `email` | `email_verifications` / `schema/email-verifications.ts:22` |
| 2 | `requested_ip` | `ip_address` | `requestedIp` | `ipAddress` | `email_verifications` / `:24` |
| 3 | `requested_user_agent` | `user_agent` | `requestedUserAgent` | `userAgent` | `email_verifications` / `:25` |
| 4 | `requested_ip` | `ip_address` | `requestedIp` | `ipAddress` | `email_change_requests` / `schema/email-change-requests.ts:26` |
| 5 | `requested_user_agent` | `user_agent` | `requestedUserAgent` | `userAgent` | `email_change_requests` / `:27` |
| 6 | `requested_ip` | `ip_address` | `requestedIp` | `ipAddress` | `password_resets` / `schema/password-resets.ts:22` |

- **Reason:** every row in these tables *is* a request, so `requested_`/`_at_request_time` duplicates context already in the table name. `user_agent`/`ip_address` match the existing `auth_sessions` columns, removing a same-codebase inconsistency.
- **Risk:** Low — verified internal-only (absent from `apps/api/schema/**`, `apps/api/generated/**`, `apps/dashboard/**`). Mappers (`auth/mappers/email-change-request.ts`) already hide these fields.
- **Migration strategy:** Direct `ALTER TABLE … RENAME COLUMN` per column (owner-authored SQL or drizzle-kit interactive rename; see Migration strategy). Code + migration land together.
- **Code impact:**
  - `schema/email-verifications.ts`, `schema/email-change-requests.ts`, `schema/password-resets.ts`
  - `repositories/email-verifications.repo.ts` (rate-limit method params `requestedIp` → `ipAddress`), `repositories/email-change-requests.repo.ts`, `repositories/password-resets.repo.ts`
  - `apps/api/src/modules/auth/helpers/email-verification.ts`; mutations `register.ts`, `request-email-verification.ts`, `verify-email.ts`, `request-email-change.ts`, `request-password-reset.ts`
- **Test impact:** `auth/email-verification.integration.test.ts`, `auth/email-change.integration.test.ts`, `auth/password-reset.integration.test.ts`, `repositories/email-verifications.repo.integration.test.ts`, `repositories/password-resets.repo.integration.test.ts`.
- **Owner decision needed:** No (convention already chosen: `ip_address`/`user_agent`/`email`).

### Batch 2 — Token lifecycle consistency

| Current DB | Proposed DB | Current TS | Proposed TS | Table / file |
|---|---|---|---|---|
| `used_at` | `consumed_at` | `usedAt` | `consumedAt` | `password_resets` / `schema/password-resets.ts:24` |

- **Reason:** the same "token spent" concept is `consumed_at` on `email_verifications`, `email_change_requests`, and `oauth_states`; only `password_resets` says `used_at`.
- **Risk:** Med — also touches the partial unique index predicate (`password_resets_user_active_idx`) and the **check constraint** `password_resets_used_or_superseded_check` (rename to `…_consumed_or_superseded_check`), plus repo method `markUsedIfValidByTokenHash` (param `usedAt` → `consumedAt`; consider method → `markConsumedIfValidByTokenHash`).
- **Migration strategy:** Direct rename: `ALTER TABLE … RENAME COLUMN used_at TO consumed_at` + `ALTER TABLE … RENAME CONSTRAINT` for the check + index recreate. Internal-only.
- **Code/Test impact:** `repositories/password-resets.repo.ts` + integration test; `apps/api/src/modules/auth/mutations/*password*`.
- **Owner decision needed:** Yes — whether the consistency win justifies renaming a constraint + method (vs. KEEP).

### Batch 3 — Redacted-error naming unification

| Current DB | Proposed DB | Current TS | Proposed TS | Table |
|---|---|---|---|---|
| `last_error_message_redacted` | `last_error_redacted` | `lastErrorMessageRedacted` | `lastErrorRedacted` | `email_outbox` |
| `last_error_redacted` | *(keep — canonical)* | `lastErrorRedacted` | — | `billing_action_outbox` |
| `error_message_redacted` | `last_error_redacted` *(CONSIDER)* | `errorMessageRedacted` | `lastErrorRedacted` | `stripe_events` |

- **Reason:** three names for one concept. `last_error_redacted` is the shortest clear form, already used by `billing_action_outbox`, and pairs with `email_outbox.last_error_code`.
- **Risk:** Med — internal-only (consumers are worker logging in `packages/email`, `packages/billing`; never an external payload). After rename, align repo input types: `email-outbox` repo `ScheduleRetryInput`/`MarkFailedInput.errorMessageRedacted` → `lastErrorRedacted`.
- **Migration strategy:** Direct `ALTER TABLE … RENAME COLUMN` on `email_outbox` (and `stripe_events` if the CONSIDER is accepted).
- **Code impact:** `schema/email-outbox.ts`, `repositories/email-outbox/{settle.ts,types.ts}`, `packages/email/src/worker/*`, `packages/email/src/outbox/settle.ts`. (Stripe variant: `schema/stripe-events.ts`, `repositories/stripe-events.repo.ts`.)
- **Owner decision needed:** Yes — include `stripe_events` (semantics differ: single processing error, not a retry "last error").

### Batch 4 — Shared actor-type enum rename

| Current | Proposed | Current TS symbols | Proposed TS symbols |
|---|---|---|---|
| PG type `issued_by_actor_type` | `actor_type` | `issuedByActorTypeEnum` / `issuedByActorTypeValues` / `IssuedByActorType` | `actorTypeEnum` / `actorTypeValues` / `ActorType` |

- **Reason:** the enum is reused by `check_ins` for `checked_in_by_actor_type` **and** `undone_by_actor_type`; its current name describes only `assigned_items` issuing. The enum's own comment says "polymorphic actor type shared by item issuing and check-in records."
- **Scope note:** only the **type** name changes. The **columns** (`issued_by_actor_type`, `checked_in_by_actor_type`, `undone_by_actor_type`) keep their meaningful prefixes.
- **Naming caveat:** `activity_log.actor_type` is an unrelated **text** column with a different 2-value set (`user`, `system`). A PG enum **type** named `actor_type` can coexist with that column technically, but if the conceptual overlap is unwanted, use **`domain_actor_type`** (or `actor_kind`) instead. → owner decision on the exact target.
- **Risk:** Med-High. `ALTER TYPE issued_by_actor_type RENAME TO actor_type` is clean in Postgres, **but Drizzle's `db:generate` may emit DROP TYPE + CREATE TYPE** (data-destructive). This is the prime "owner-reviewed manual SQL" case (`migrations/**` write-fenced).
- **Code impact:** `enums/assigned-items.ts`, `enums/index.ts`, `schema/assigned-items.ts`, `schema/check-ins.ts`, `schema/index.ts`, `repositories/assigned-items.repo.ts`, `repositories/check-ins.repo.ts`. No GraphQL impact (not exposed).
- **Owner decision needed:** Yes — final target name (`actor_type` vs `domain_actor_type`) and confirmation the generated migration is a `RENAME`, not DROP/ADD.

## CONSIDER candidates

1. **`stripe_events.error_message_redacted` → `last_error_redacted`** — align with Batch 3, or KEEP (different semantics). Lean: include only if full uniformity is wanted.
2. **`assigned_items.issued_by_actor_type`/`_id` columns → `issuer_type`/`issuer_id`** — *lean KEEP*. The prefix parallels `issued_at`/`issue_source` and flags the FK-less polymorphic actor.
3. **`check_ins.undone_by_actor_*` → `undo_actor_*`** — *lean KEEP* for parallelism with `checked_in_by_actor_*`.
4. **Unique-index suffix normalization (cosmetic, in scope)** — standardize the 24 `_idx` unique indexes to `_unique` (or vice-versa). 24 `ALTER INDEX … RENAME`. Zero runtime benefit; index names surface nowhere outside the schema. **Lowest value; do last or skip.**
5. **`created_by`/`updated_by` → `created_by_user_id`/`updated_by_user_id` (cosmetic, in scope)** — align `events`, `event_dates`, `event_memberships` (and `workspaces.deactivated_by` → `deactivated_by_user_id`) to the majority spelling. Both forms are already clear → high churn for low gain. **Do last or skip.** Verify `Event.createdBy`-style GraphQL fields stay mapper-stable.
6. **`partner_contacts_one_primary` → `partner_contacts_one_primary_unique`** — trivially align the lone suffix outlier.

## KEEP decisions

- **Lifecycle timestamps:** `created_at`, `updated_at`, `deleted_at`, `archived_at`, `deactivated_at`, `consumed_at`, `superseded_at`, `expires_at`, `revoked_at`, `cancelled_at`, `completed_at`, `processed_at`, `received_at`, `joined_at`, `removed_at`, `accepted_at`, `undone_at`, `checked_in_at`, `issued_at`, `locked_at`, `sent_at`, `failed_at`, `next_attempt_at`, `next_retry_at` — all clear and conventional.
- **FK/scope ids:** `workspace_id`, `event_id`, `attendee_id`, `guestlist_id`, `item_id`, `event_date_id`, `user_id`, `role_id`, etc.
- **Actor columns on `check_ins` / `assigned_items`:** `checked_in_by_actor_*`, `undone_by_actor_*`, `issued_by_actor_*` — verbose **on purpose**; the prefixes disambiguate two actor pairs and signal the polymorphic, FK-less design. (Only the shared enum **type** is renamed in Batch 4.)
- **`activity_log` actor/target columns** (`actor_type`, `actor_user_id`, `actor_label`, `target_type`, `target_id`) — public `String!` passthrough; clear; renaming would ripple to the API for no gain.
- **`email_change_requests.old_email` / `new_email`** — clear pair; `new_email` is public; mapper hides `old_email`.
- **`attendees.display_number`, `guestlists.code_prefix` / `briefing_template_id`, `workspace_billing.payment_method_*`** — public and clear (or reserved-but-clear).
- **Hashes:** `token_hash`, `cancel_token_hash`, `state_hash`, `nonce_hash`, `recipient_hash`, `refresh_token_hash`, `invitation_token_hash`.
- **Named FKs** `event_memberships_membership_fk`, `attendee_custom_field_values_custom_field_fk` — explicitly named to stay under Postgres's 63-byte identifier limit (documented in-schema). KEEP names.
- **`email_outbox` contract-ish columns:** `template_key`, `provider_message_id` (pub/sub metadata contract), `email_provider` values (`resend`/`capture` worker config) — external/contract; KEEP.
- **All domain enum value sets** (item categories, partner types, subscription statuses, etc.) — domain-appropriate; mapper-insulated from clients.

## DEFER decisions

- **Public GraphQL enum/scalar VALUE strings** that reach clients verbatim where the mapper is a passthrough — specifically `activity_log.actor_type` / `target_type` raw strings (`String!`, no `toGql` conversion). The DB columns are KEEP; if their *values* ever need renaming, DEFER until a coordinated client release. No rename proposed now.

## Migration strategy

General rules for **every** item above:

- **Direct rename migration** is the right tool for all of these (internal columns; code + migration ship together; no production read/write split needed):
  - Columns: `ALTER TABLE <t> RENAME COLUMN <old> TO <new>;`
  - Enum type (Batch 4): `ALTER TYPE issued_by_actor_type RENAME TO actor_type;`
  - Check constraints (Batch 2): `ALTER TABLE <t> RENAME CONSTRAINT <old> TO <new>;`
  - Indexes (cosmetic): `ALTER INDEX <old> RENAME TO <new>;`
- **`migrations/**` is write-fenced** (hand-authored SQL is denied by policy). Scaffold a custom migration with `drizzle-kit generate --custom`; the **SQL body must be authored/approved by the owner**.
- **Drizzle drop/add hazard:** `pnpm db:generate` may render a column/enum rename as **DROP + ADD** (data loss). Use the drizzle-kit **interactive rename** prompt or owner-authored `RENAME` SQL, and **manually review every generated migration** to confirm it is a `RENAME`. Never accept a DROP/ADD for a rename.
- **Snapshot drift caveat:** `db:check` / `codegen:check` validate the migration **chain**, not live-schema-vs-snapshot drift — a rename done wrong can pass checks yet diverge. Confirm with an actual apply against a disposable Postgres.
- **No compatibility/dual-write window** is needed for any item (all internal-only, single deploy). The only multi-step case would be if any column later proves to be read by an external system — none found here.
- **TS-only alias** is *not* recommended for these: Drizzle property names map 1:1 to columns; keeping the DB name but aliasing only in TS would re-introduce the mismatch the audit is removing. Use real column renames.

## Recommended implementation batches

> Each batch = one PR, lands code + migration together, internal-only. Owner authors/reviews SQL.

### Batch 1 — Auth snapshot/audit columns *(do first)*
- **Files:** `schema/email-verifications.ts`, `schema/email-change-requests.ts`, `schema/password-resets.ts`; the three matching repos; `apps/api/src/modules/auth/{helpers/email-verification.ts,mutations/register.ts,mutations/request-email-verification.ts,mutations/verify-email.ts,mutations/request-email-change.ts,mutations/request-password-reset.ts}`; integration tests listed above.
- **Migration required:** Yes. **Type:** Direct `RENAME COLUMN` (×6).
- **Risk:** Low.
- **Verification:** `pnpm db:check`; apply migration to disposable PG; `pnpm typecheck`; auth integration tests with `TEST_DATABASE_URL`; `rg "requested_ip|requested_user_agent|email_at_request_time"` returns only historical docs/old migrations.
- **Commit:** `refactor(db): drop redundant requested_/at_request_time prefixes on auth token columns`
- **Rollback:** reverse `RENAME COLUMN` migration; revert the PR.

### Batch 2 — `password_resets.used_at` → `consumed_at`
- **Files:** `schema/password-resets.ts`; `repositories/password-resets.repo.ts` (+ integration test); auth password mutations.
- **Migration required:** Yes. **Type:** Direct `RENAME COLUMN` + `RENAME CONSTRAINT` + partial-unique-index recreate.
- **Risk:** Med.
- **Verification:** as Batch 1 + assert the active-token partial index still enforces uniqueness.
- **Commit:** `refactor(db): align password_resets.used_at with consumed_at lifecycle naming`
- **Rollback:** reverse migration; revert PR.

### Batch 3 — Redacted-error unification (`email_outbox`)
- **Files:** `schema/email-outbox.ts`; `repositories/email-outbox/{settle.ts,types.ts}`; `packages/email/src/{worker/*,outbox/settle.ts}`. *(+ stripe variant if CONSIDER accepted.)*
- **Migration required:** Yes. **Type:** Direct `RENAME COLUMN`.
- **Risk:** Med (worker logging only).
- **Verification:** `pnpm db:check`; `packages/email` + `packages/billing` worker tests; grep for the old TS symbol.
- **Commit:** `refactor(db): unify redacted-error column naming to last_error_redacted`
- **Rollback:** reverse migration; revert PR.

### Batch 4 — Shared actor-type enum rename
- **Files:** `enums/assigned-items.ts`, `enums/index.ts`, `schema/{assigned-items.ts,check-ins.ts,index.ts}`, `repositories/{assigned-items.repo.ts,check-ins.repo.ts}`.
- **Migration required:** Yes. **Type:** Owner-authored `ALTER TYPE … RENAME TO` (verify NOT drop/create).
- **Risk:** Med-High.
- **Verification:** apply to disposable PG and confirm enum values intact + no DROP TYPE; `pnpm typecheck`; assigned-items + check-ins integration tests.
- **Commit:** `refactor(db): rename issued_by_actor_type enum to actor_type (shared by check-ins)`
- **Rollback:** reverse `ALTER TYPE` rename; revert PR.

### Batch 5 — Unique-index suffix normalization *(cosmetic; do last or skip)*
- **Files:** schema index definitions across ~13 tables.
- **Migration required:** Yes. **Type:** `ALTER INDEX … RENAME` (×~24).
- **Risk:** Low individually; high churn; **zero runtime benefit**.
- **Verification:** `pnpm db:check`; confirm index set unchanged except names.
- **Commit:** `chore(db): normalize unique-index names to _unique suffix`
- **Rollback:** reverse migration.

### Batch 6 — `created_by`/`updated_by` → `*_user_id` alignment *(cosmetic; do last or skip)*
- **Files:** `schema/{events.ts,event-dates.ts,event-memberships.ts,workspaces.ts}` + their repos/mappers.
- **Migration required:** Yes. **Type:** Direct `RENAME COLUMN`.
- **Risk:** Med churn; verify GraphQL `createdBy`/`updatedBy` resolvers remain mapper-stable.
- **Verification:** `pnpm codegen:check`; events/workspaces integration tests.
- **Commit:** `chore(db): align created_by/updated_by columns to *_user_id`
- **Rollback:** reverse migration.

### No-action list
See **KEEP decisions** and **DEFER decisions** above (lifecycle timestamps, scope FKs, actor columns, public clear columns, hashes, named FKs, domain enum values).

## Owner decisions needed

1. **Batch 2** — accept `used_at` → `consumed_at` (renames a check constraint + repo method) or KEEP? *(Recommend: do it.)*
2. **Batch 3 / stripe** — include `stripe_events.error_message_redacted` in the unification, or keep it (different semantics)?
3. **Batch 4 target name** — `actor_type` vs `domain_actor_type` (avoid conceptual overlap with `activity_log.actor_type`); and confirm the migration is a `RENAME`, not DROP/ADD.
4. **Batches 5 & 6 (cosmetic)** — proceed, or skip? They are the lowest-value, highest-churn items even though opted into scope.
5. **CONSIDER #2/#3** — confirm KEEP for `issued_by_actor_*`/`undone_by_actor_*` **columns** (recommended), so only the enum type is touched.

## Do-not-touch list

- `migrations/**` — write-fenced; never hand-edit committed migrations or meta snapshots; renames go in a **new** owner-reviewed migration.
- Generated artifacts (`apps/api/generated/**`, codegen output, `pnpm-lock.yaml`).
- Public GraphQL field names and enum VALUE strings (insulated by `toGql*` mappers — keep DB renames internal; do not change SDL).
- Historical docs under `docs/specs/**` and `docs/tasks/**` (point-in-time records).
- Named FKs `event_memberships_membership_fk`, `attendee_custom_field_values_custom_field_fk` (63-byte-limit workaround).
- Actor **columns** on `check_ins`/`assigned_items` (Batch 4 renames only the enum **type**).

## Suggested next prompt

> Implement **Batch 1** of `docs/tasks/0000-database-naming-audit.md` (auth snapshot/audit column
> renames): `email_at_request_time → email`, `requested_ip → ip_address`,
> `requested_user_agent → user_agent` on `email_verifications`, `email_change_requests`,
> `password_resets` (IP only). Update schema, the three repos (rate-limit param names), the auth
> mutations/helpers, and integration tests. Generate the migration via the drizzle-kit interactive
> **rename** flow (NOT drop/add) and paste the SQL for my review before applying — `migrations/**`
> is write-fenced. Do not change any GraphQL SDL. Verify with `pnpm db:check`, `pnpm typecheck`,
> and the auth integration tests against a disposable Postgres.
