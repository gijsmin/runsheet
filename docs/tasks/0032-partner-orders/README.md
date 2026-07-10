# 0032 Partner Orders — Tasks

Status: **in progress** — tasks **01–10 implemented** on `feature/partner-orders` (commits `69aaff49…be1d0f45`, 2026-07-09). **Revision B (Order Detail UX alignment, 2026-07-09) added tasks 11–14** — open. The spec's §Revision B and rewritten §UI Notes are leading over task 09's v1 six-tab detail layout and over the June `claude-design-export` order canvas.

## Spec

[`docs/specs/0032-partner-orders-and-internal-review.md`](../../specs/0032-partner-orders-and-internal-review.md) — Status: **approved**.

> **Implementation gate (executed):** task **01** was the approval gate; it ran 2026-07-09 with owner
> sign-off — the spec is **approved**, its open questions carry recorded resolutions, and the
> domain-doc amendment targets are recorded in the spec's §Approval Record for the implementation
> passes to apply. 0033 remains draft, gated on its own task 01.

Paired with [`docs/tasks/0033-external-partner-order-portal/`](../0033-external-partner-order-portal/README.md)
— the external portal that consumes everything this folder builds. The ownership matrix in both specs
(§Boundary) is binding: this folder owns the model, rules, and internal surfaces; 0033 owns everything
partner-facing.

## Overview

An order is a controlled, event-specific request from the organizer to one workspace partner. This
task set delivers the **internal** side of partner orders:

- **Data model** — `orders` (per-event `ORD-N`, seven stored statuses, approval mode, deadline,
  attendee cap, direct `order_page` template selector, stored portal access key, soft delete),
  `order_contacts` (recipient snapshots), `order_guestlist_access`, `order_item_allocations` with an
  explicit allocation **scope** (`attendee` | `order`), plus repositories.
- **Assigned-items extension** — one machinery for attendee-scoped **and** order-scoped item request
  rows (same catalog, two request scopes; explicit `scope` discriminator + CHECK, never a bare
  nullable `attendee_id`), row-level `review_note`, `attendees.order_id`.
- **Validation, permissions, plan limits** — Zod inputs, the 12-key `order.*` permission family with
  seeded role grants, `partner_orders_per_event` enforcement (create-time gate + real usage counts).
- **API + lifecycle** — orders module with CRUD, send (coverage/template/contact gates, access-key
  generation, invite enqueue), strict approve (zero pending children), decline, request changes,
  reopen, close, and portal-link reveal/regenerate/revoke.
- **Internal review** — reuse of the shipped attendee/assigned-item review machinery, extended with
  reviewer notes and order-scoped rows, split into per-person and order-level queues.
- **`order_page` authoring contract** — six required functional block kinds, required/default blocks,
  `order.*`/`partner.*` variables, template selection validation, internal preview-as-order.
- **Emails + activity** — fixed transactional invite/changes-requested emails through the outbox;
  internal-actor activity strings with redaction-safe metadata.
- **Dashboard Orders area** — event-scoped route, list, detail with review/portal/template surfaces.
- **Tests + rollout** — scenario-driven integration suites (security company / food stand /
  production supplier), unit coverage, verification and rollout checklist.

The **external portal runtime** (key verification, portal endpoints, rendering/hydration, partner
writes, partner-actor activity) is owned by `0033` and is out of scope for every task here.

## Task order

| # | Task file | Layer | Purpose | Deps |
|---|---|---|---|---|
| 01 | [01-spec-audit-and-sequencing.md](01-spec-audit-and-sequencing.md) | docs | Approval gate: ratify spec, close OQs with defaults, record domain-doc amendment targets, re-verify seams | — |
| 02 | [02-data-model-enums-and-repositories.md](02-data-model-enums-and-repositories.md) | db | Order enums + four new tables + repositories (advisory-lock `ORD-N`, count helpers) | 01 |
| 03 | [03-assigned-items-and-attendee-order-extensions.md](03-assigned-items-and-attendee-order-extensions.md) | db | `assigned_items` scope/order extension + `review_note`; `attendees.order_id` + `review_note` | 02 |
| 04 | [04-validation-permissions-and-plan-limits.md](04-validation-permissions-and-plan-limits.md) | packages | Zod inputs; `order.*` permission catalog + role grants; plan-limit guard + real usage counts | 02, 03 |
| 05 | [05-order-api-lifecycle-and-access-key-actions.md](05-order-api-lifecycle-and-access-key-actions.md) | backend + gql | Orders module: CRUD, send, lifecycle actions, access-key actions, queries, SDL | 02, 03, 04 |
| 06 | [06-review-allocation-and-row-notes.md](06-review-allocation-and-row-notes.md) | backend | Child-review extensions (notes, order-scoped rows), allocation counting, advisory lock | 03, 05 |
| 07 | [07-order-page-block-contract-editor-and-preview.md](07-order-page-block-contract-editor-and-preview.md) | shared + backend + frontend | Six `order_page` block kinds, required/default blocks, variables, selection validation, editor cards, preview-as-order | 02, 05 |
| 08 | [08-emails-activity-and-audit-safety.md](08-emails-activity-and-audit-safety.md) | backend + email | Fixed invite/changes-requested emails; internal activity strings; metadata redaction | 05 |
| 09 | [09-dashboard-orders-area.md](09-dashboard-orders-area.md) | frontend | Orders route + nav, list, detail tabs, configuration, send dialog, `portal_editable` toggle — **detail layout superseded in part by 14** | 05, 06, 07, 08 |
| 10 | [10-tests-verification-and-rollout.md](10-tests-verification-and-rollout.md) | all | Scenario integration suites, unit coverage, manual QA, rollout checklist | all |
| 11 | [11-order-identity-and-editing-extensions.md](11-order-identity-and-editing-extensions.md) | db + backend | `orders.name`, draft-only partner change, primary-contact designation, manual attendee attach/remove | 02–06 |
| 12 | [12-order-custom-fields.md](12-order-custom-fields.md) | db + backend + settings UI | `order_custom_fields` + values, definition CRUD + settings surface, value-set mutation | 02, 05 |
| 13 | [13-order-remarks.md](13-order-remarks.md) | db + backend | `order_remarks` mirror of attendee remarks, `order.remarks.manage`, activity strings | 02, 05 |
| 14 | [14-order-detail-attendee-parity.md](14-order-detail-attendee-parity.md) | frontend | Detail rebuilt in the attendee-detail language: Overview / Attendees / Remarks / History, sidebar, inline editing, reused allocation/review machinery | 11, 12, 13 |

## Dependency graph

```
01 ─► 02 ─► 03 ─► 04 ─► 05 ─┬─► 06 ─┐
                            ├─► 07 ─┼─► 09 ─► 10          (implemented)
                            └─► 08 ─┘
Revision B:      (02–06) ─► 11 ─┐
                 (02, 05) ─► 12 ─┼─► 14
                 (02, 05) ─► 13 ─┘
```

06/07/08 are parallelizable after 05 (separate lanes: review helpers / template layer / email+activity).
11/12/13 are parallelizable (separate lanes: orders+attendees mutations / new custom-field tables+module / new remarks table+mutations); 14 is frontend-only and lands last.

## Suggested implementation sequence

1. **01** Ratify spec 0032 (+ Approval Record); close open questions; record domain-doc amendment targets.
2. **02** Enums + four tables + repositories (`pnpm db:generate`, additive).
3. **03** `assigned_items` / `attendees` extensions (additive; `scope` default backfills existing rows).
4. **04** Validation schemas, permission catalog + grants, plan-limit guard + usage read model.
5. **05** Orders API module: CRUD + send + lifecycle + access-key actions + SDL (`pnpm codegen`).
6. **06 / 07 / 08** in parallel: review/allocation helpers · template block contract + preview · emails + activity.
7. **09** Dashboard Orders area (needs the GraphQL fields from 05–08).
8. **10** Tests, verification, rollout checklist.
9. **11 / 12 / 13** in parallel (Revision B backend: identity+editing · custom fields · remarks).
10. **14** Order detail rebuilt to attendee-detail parity (consumes 11–13; supersedes 09's detail
    layout — list/create/send surfaces from 09 stay).

## Cross-spec dependencies

- **0030 (Partners):** owns `partners` / `partner_contacts` and their read hooks — order configuration
  selects among them; contacts are snapshotted per send.
- **0026 (Guestlists + custom fields):** owns guestlists and `custom_fields.portal_editable`
  (column exists, hidden from the dashboard today) — this folder adds the config surface (09) and the
  send-time coverage gate (05).
- **0027 / 0029 / 0035 (Items, assigned items, issuing):** own the item catalog,
  `items.assignment_scope` (display metadata today; enforced by 02), and the shipped assigned-item
  status/review machinery (`pending/approved/declined/revoked`, transitions, batch orchestration,
  review bar UI) that 03/06 extend and **reuse — never reimplement** (spec D12).
- **0036 (Date-specific attendees):** date rules the portal enforces; allocations may be date-scoped.
- **0031 / 0038A (Templates + assignment):** own the template editor/block model and validation
  catalogs. `template_assignments` has **no order target** — order template selection is the direct
  `orders.portal_template_id` selector (spec §Sequencing); no dormant selectors.
- **0037 (External briefing):** owns the shipped access-key credential helper
  (`packages/auth/src/access-key/access-key.ts`) and the external runtime + render spine that 0033
  reuses. The order access key follows the 0037 stored-key pattern.
- **0010 (Email outbox):** owns `enqueueEmail` + outbox body encryption/purge used by 08.
- **0033 (External portal):** consumes everything here. The `sent → submitted` transition and all
  partner-actor activity are triggered by 0033 against rules defined in this folder. Seams this
  folder must leave for 0033: shared allocation counting + per-order advisory lock (06), the
  note-clear-on-partner-edit rule (06), the transition table (05), the activity registry split (08),
  the block contract + fallback flag surface (07).

## Out of scope (global)

External portal runtime (0033: key verification, portal endpoints, rendering/hydration, partner
writes, partner-actor activity, rate limits, CORS/CSRF carve-outs, state pages) · rendering
user-authored `order_email` templates (MVP order emails are fixed transactional templates; templated
order email is a named follow-up spec) · **free-text partner special requests** (structured item
catalog + request scope only; organizer `instructions`, `changes_requested_message`, and reviewer
notes are unaffected) · **fulfillment / issuing / delivery** (approval is a review decision;
order-scoped rows are not issuable in MVP; 0035 territory) · per-date / per-shift attendee allocation ·
per-contact keys or attribution · per-allocation approval-mode overrides · order file uploads,
payments/checkout, reports, event-default `order_page` assignment slots, deadline reminder emails,
approved/declined partner notice emails, portal CSV import.

## Guardrails / safety (global — repeated per task)

- **`orders.access_key` is a write-capable bearer secret.** Never projected on GraphQL types, lists,
  or exports; never in activity metadata, summaries, logs, or analytics; reveal is permission-gated
  and one-time per call; key-bearing emails use outbox body encryption (`containsTokenUrl: true`).
- **Stored access key only (0037 pattern, spec D2).** No hashed or expiring portal-token table, no
  per-recipient token records, no second clock beside the deadline. Regeneration is the invalidation
  mechanism; revoke = `portal_active = false`.
- **Seven stored statuses only** (`draft, sent, submitted, changes_requested, approved, declined,
  closed`). Badges like needs-review / read-only / overdue are **derived at read time — never stored**.
- **Strict approve (D5):** zero pending child rows required; declined children are fine; approval
  never cascades in either direction; **approval ≠ fulfillment**.
- **One item catalog, two request scopes (D1).** No separate request table; no free-text channel;
  order-level needs are never attached to a person's row.
- **Review reuses shipped machinery (D12)** — no parallel review implementation.
- **Backend permission checks are mandatory** on every resolver; workspace isolation enforced
  server-side; `assertEventEditable` on mutations.
- **Migrations are write-fenced:** schema via `pnpm db:generate`; never hand-edit `migrations/**` or
  generated GraphQL artifacts (`pnpm codegen`).
- Required `order_page` blocks are validated server-side at save, selection, and send — a template
  can never remove the partner's ability to submit.

## Verification commands

> This task set is **docs-only**; the commands below are for the **future implementation** passes,
> recorded here, **not run** during task authoring.

```bash
pnpm db:generate && pnpm db:check        # additive schema DDL
pnpm codegen && pnpm codegen:check       # GraphQL types in sync
pnpm typecheck && pnpm lint
pnpm test                                # unit
TEST_DATABASE_URL=postgres://…:55432/… pnpm test:integration
pnpm verify                              # full gate
```

## Completion checklist

- [ ] Spec 0032 ratified with Approval Record; OQ defaults recorded; domain-doc amendment targets listed (01).
- [ ] Enums + `orders` / `order_contacts` / `order_guestlist_access` / `order_item_allocations` +
      repositories with advisory-lock `nextDisplayNumberForEvent` and count helpers (02).
- [ ] `assigned_items` carries both request scopes via explicit `scope` + CHECK; `review_note` on rows
      and attendees; `attendees.order_id`; attendee-keyed surfaces exclude order-scoped rows (03).
- [ ] `order.*` permission family seeded; Zod inputs; plan limit enforced at create with real usage
      counts (04).
- [ ] Full lifecycle + access-key actions + queries + SDL, with the strict-approve and coverage gates
      and their exact error copy (05).
- [ ] Child review handles notes + order-scoped rows through the existing machinery; allocation
      counting + advisory lock shared with the 0033 submit path (06).
- [ ] `order_page` contract complete: six required blocks, defaults, variables, selection validation,
      editor cards, preview-as-order (07).
- [ ] Invite + changes-requested emails registered and enqueued in-transaction; all internal activity
      strings recorded with redaction-safe metadata (08).
- [ ] Dashboard Orders area complete with review, portal/template, and configuration surfaces (09).
- [ ] All three persona scenario suites green; lifecycle/allocation/permission matrices covered;
      rollout checklist executed (10).
- [ ] `orders.name`, draft-only partner change, primary-contact designation, manual attendee
      attach/remove shipped with their validation matrices (11).
- [ ] Order custom fields: definitions + values + settings surface + value-set mutation (12).
- [ ] Order remarks: table, mutations, `order.remarks.manage`, activity strings (13).
- [ ] Order detail speaks the attendee-detail language: Overview / Attendees / Remarks / History,
      summary sidebar, inline editing, split allocation groups, reused review machinery — the
      mixed-scope scenario (wristbands / tent / walkie-talkies) reads and reviews correctly (14).

## Definition of done

- [ ] `pnpm verify` green; integration suite green with `TEST_DATABASE_URL`.
- [ ] `access_key` never appears in any GraphQL type, list, export, activity metadata, or log.
- [ ] An order can be approved **only** with zero pending child rows; approving/declining an order
      never changes a child row's status.
- [ ] Attendee-keyed surfaces (attendee detail, check-in, briefing, per-attendee counts) never return
      order-scoped rows; issue actions on order-scoped rows are rejected.
- [ ] Send is blocked without ≥1 contact, a valid same-event active `order_page` template with all
      required blocks, and full portal-field coverage.
- [ ] No stored badge columns beyond the seven statuses; derived states computed at read time.
