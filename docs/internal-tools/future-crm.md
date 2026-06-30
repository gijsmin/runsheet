# Future phase — Twenty CRM & contact-form integration (deferred)

Twenty CRM and the website-contact-form → CRM flow were **explicitly deferred** out of this
phase. This page preserves the intent and the groundwork so a later phase can pick it up
without re-discovery. **Nothing here is implemented.**

## Why deferred

- **Capacity.** The shared dev VM is a `t3a.medium` (4 GB). Twenty (a Node server **plus** a
  worker, ~2 GB) on top of api + worker + Postgres + Valkey is too tight without resizing the
  instance. Dozzle/Beszel/Uptime Kuma are lightweight and fit; Twenty does not.
- **Sequencing.** The contact-form integration and the CRM provisioning module depend on Twenty
  being live with an API key, so they cannot land before Twenty is deployed and configured.

## If/when revived — intended shape

**Deploy (Kamal, same patterns as this phase):**
- Twenty server + worker as Kamal apps via thin GHCR wrappers (`FROM twentycrm/twenty:<pin>`),
  fronted by kamal-proxy at `crm.runsheet.events` (orange-cloud + Cloudflare Access; single-level
  like the other tools, so free Universal SSL covers it — no ACM).
  Pin a tested tag (e.g. `v2.17.x` at time of writing — re-check upstream).
- **Reuse Postgres 18:** add a dedicated `twenty` database + least-privilege role via the
  Ansible `postgres` role (do **not** put CRM tables in the Runsheet app DB). pgBackRest backs
  up the whole cluster, so `twenty` is covered automatically.
- **Reuse Valkey:** Twenty needs Redis; use a separate DB index (e.g. `/1`) and ideally a
  dedicated ACL user. Note Twenty's BullMQ wants a non-evicting instance — verify the shared
  Valkey has no `maxmemory` eviction policy, else give Twenty its own small Valkey accessory.
- **Storage:** `STORAGE_TYPE=S_3` → reuse R2 (durable; avoids a stateful volume to back up).
- **Email:** `EMAIL_DRIVER=smtp` via Google Workspace; single-workspace mode
  (`IS_MULTIWORKSPACE_ENABLED=false`); `SERVER_URL`/`FRONT_BASE_URL=https://crm.runsheet.events`.

**Contact-form backend (does not exist today; only `apps/web` `EarlyAccessForm`, which persists
nothing):** build in `apps/api` reusing existing conventions —
- Zod validation (`@runsheet/validation` + `parseInput`), `@fastify/rate-limit` for spam
  control, capture UTM/GCLID/referrer/landing metadata.
- Look up whether the email is a Runsheet user and whether their org has an active subscription
  (`repos.users.findByEmail` → `repos.workspaceMemberships.listActiveByUser` →
  `repos.workspaceBilling.findByWorkspaceId`) to set lifecycle/customer context.
- Upsert Person/Company, create a Contact/Support Request (+ Opportunity for demo/sales), a
  follow-up Task, and notes — via Twenty's API.
- Notify the right Google Workspace inbox (`sales@`/`support@`) using the existing **Resend**
  outbox (`@runsheet/email`). Reply manually from Gmail at this stage.

**CRM config-as-code:** a `packages/crm-provisioning` package (`client/config/schema/seed/apply/
diff` + `crm:diff|apply|seed|validate`), idempotent, non-destructive, with `crm:diff` on PRs and
an explicit/gated `crm:apply` for prod.

**Do NOT sync** attendee/guest-list/invitation/check-in/item-issuance data into Twenty —
Runsheet stays the source of truth for operational event data. Twenty holds CRM/support context
only.

## Hard non-goals (unchanged)

No FreeScout, no Zammad, no PostHog, no self-hosted Sentry, no full support inbox inside
Runsheet, no Kubernetes.
