# Runsheet Docs

This directory is the source of truth for product intent, scope, and domain behavior in Runsheet.

## Purpose

Product docs explain intent and scope. Domain docs are the source of truth for business rules and data model behavior. The glossary defines terminology. Specs describe implementation slices. Code remains the source of truth for behavior that has already been implemented.

## How to Use These Docs

Read in this order before changing code or writing specs:

1. This file for the index and source-of-truth precedence.
2. The relevant `product/` files for intent, scope, glossary, and flows.
3. The relevant `domains/` files for business rules and data model behavior.
4. `ai/CONVENTIONS.md` for cross-domain conventions.
5. The specific spec file when a spec exists.

## Source-of-Truth Precedence

1. Domain docs (`domains/*`) for business rules and data model behavior.
2. Product docs (`product/*`) for intent, scope, and flows.
3. Glossary (`product/glossary.md`) for terminology.
4. Specs for implementation slices.

When two product/domain/spec docs disagree, prefer the domain doc and flag the discrepancy. When any doc disagrees with implemented code, treat the code as current behavior and update the doc before using it for new work.

## Document Status

- **Current source of truth:** maintained product/domain/dev docs and the active spec/task set.
- **Active draft:** a spec or task set intended to guide the next implementation work; it may still need product decisions before coding starts.
- **Completed/historical:** useful implementation record, but not canonical for current code when it conflicts with the repository.
- **Superseded/archive:** retained for context only; do not implement from it without rewriting.

## Do Not Invent

Do not invent tables, fields, permissions, activity types, status values, lifecycle transitions, token behavior, file ownership behavior, or portal behavior. If a needed detail is not in the docs, ask or create a product decision before implementing.

## AI Agent Guidance

- [ai/AGENTS.md](ai/AGENTS.md) — AI workflow index and tool entry-point map.
- [ai/agents/shared-agent-playbook.md](ai/agents/shared-agent-playbook.md) — Behavior contract and shared process rules for AI coding agents working in this repo.
- [ai/CONVENTIONS.md](ai/CONVENTIONS.md) — Cross-domain naming, data model, file, token, and permission conventions.
- [ai/SPEC_TEMPLATE.md](ai/SPEC_TEMPLATE.md) — Template for writing feature specs and Linear issues.

## Product Docs

High-level product intent, scope, language, and flows.

- [vision.md](product/vision.md) — Product vision, problem, positioning, principles, target users, and what Runsheet is and is not.
- [mvp.md](product/mvp.md) — MVP scope, included and out-of-scope capabilities, MVP product flows, and quality requirements.
- [glossary.md](product/glossary.md) — Canonical terminology used across product docs, specs, UI copy, API names, and database models.
- [core-flows.md](product/core-flows.md) — End-to-end product flows from workspace setup to reporting, with actors, preconditions, and rules.

## Domain Docs

Authoritative behavior and data model rules per domain.

- [workspaces.md](domains/workspaces.md) — Workspace as the top-level data and access boundary, members, settings, slug, and lifecycle.
- [users-roles-and-permissions.md](domains/users-roles-and-permissions.md) — Users, workspace memberships, workspace roles, permissions, and event memberships.
- [events.md](domains/events.md) — Events, event dates, show days, event lifecycle state, event templates, and event access.
- [guestlists.md](domains/guestlists.md) — Guestlists, guestlist configuration, slugs, code prefixes, and briefing template selection.
- [custom-fields.md](domains/custom-fields.md) — Guestlist-specific custom fields, types, required and sticky behavior, options, and validation.
- [attendees.md](domains/attendees.md) — Attendees, identity, display IDs, custom field values, statuses, briefing access, and delete rules.
- [partners.md](domains/partners.md) — Workspace-level partners, partner contacts, statuses, and reuse across events.
- [orders.md](domains/orders.md) — Event-specific partner orders, allocations, approval modes, portal tokens, statuses, and templates.
- [items.md](domains/items.md) — Event-scoped items, downloadable vs non-downloadable, assigned item rows, allocation, and issuing rules.
- [templates.md](domains/templates.md) — Event templates (hub): types (`briefing_page`, `order_page`, `attendee_email`, `order_email`), the typed `TemplateDocument` model (Tiptap is editor-only), template definitions, lifecycle, and selection rules.
- [template-blocks.md](domains/template-blocks.md) — Block model: system/editable/hybrid categories, the `BlockCapabilities` matrix, required + default blocks per type, hybrid locked-action blocks, and block validation/error states.
- [template-rendering.md](domains/template-rendering.md) — Shared rendering pipeline: variable + context resolution, visibility-rule evaluation, server-managed action-URL injection, media resolution, and preview behavior.
- [briefing-pages.md](domains/briefing-pages.md) — Personalized briefing pages, briefing codes, dynamic rendering, and downloads from briefing pages.
- [files.md](domains/files.md) — Shared file model for workspace logos, event images, user avatars, template media, and downloadable item files. Files are workspace-scoped, event-scoped, or user-scoped depending on kind. Linking records reference files by `*_file_id`. Order uploads are not part of MVP.
- [check-in.md](domains/check-in.md) — Live check-in, check-in records, undo check-in, item issuing during check-in, and search by Attendee ID.
- [reports.md](domains/reports.md) — Reporting model, charts via Recharts, CSV and PDF exports, and report types.
- [activity.md](domains/activity.md) — Activity log entries, actors, metadata, feeds, retention, and security rules. Canonical authority for activity type strings.

## Frontend Conventions

- [i18n.md](i18n.md) — Translation package conventions for `@runsheet/i18n` plus the `@runsheet/i18n2` web split.

## Architecture Decisions

- [adr/0001-i18n-package-direction.md](adr/0001-i18n-package-direction.md) — Current split between the product-app translator and web localization package.

## Engineering Docs

- [dev/operating-manual.md](dev/operating-manual.md) — Commands, architecture rules, runtime boundaries, database workflow, security rules, and test expectations.
- [dev/async-jobs-and-events.md](dev/async-jobs-and-events.md) — API/worker async ownership, `@runsheet/pubsub` messaging, domain events, email/billing outbox workers, env vars, and rollout guidance.

## Architecture

Conceptual overviews of how the system is hosted and structured. Canonical detail lives in `infra/docs/*` and the ADRs
in `infra/adr/*`; these pages are the high-level map.

- [architecture/hosting.md](architecture/hosting.md) — Where each surface runs (Cloudflare Pages vs the self-hosted VM).
- [architecture/domains.md](architecture/domains.md) — Per-environment domain map (prd `runsheet.events`, dev `dev.runsheet.events`).
- [architecture/frontend-apps.md](architecture/frontend-apps.md) — `apps/web` (marketing), `apps/dashboard` (app), `apps/external` (public runtime), and why they're separate.
- [architecture/seo-marketing.md](architecture/seo-marketing.md) — SEO-first marketing site; environment-gated indexability.
- [observability/README.md](observability/README.md) — Phased SigNoz technical observability docs and ADRs.

## Infrastructure & Deployment

- [../infra/README.md](../infra/README.md) — Hosting (self-hosted VM + Cloudflare), deployment / release / secrets strategy, and ADRs.
- [../infra/docs/cloudflare-pages.md](../infra/docs/cloudflare-pages.md) — Marketing + dashboard on Cloudflare Pages (build, deploy, domains, caching).

## Internal Tooling

Historical internal-tool docs remain until the observability cleanup PR. Dozzle, Beszel, and Uptime Kuma were planned/configured in the repo but never deployed, and are pending removal before rollout.

- [internal-tools/overview.md](internal-tools/overview.md) — Historical planned-tool docs retained until the cleanup PR.
