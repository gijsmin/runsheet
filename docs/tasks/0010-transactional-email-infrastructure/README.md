# 0010 Transactional Email Infrastructure Tasks

## Spec

[docs/specs/0010-transactional-email-infrastructure.md](../../specs/0010-transactional-email-infrastructure.md) — Status: shipped.

> Audit (2026-05-21): React Email package, outbox/worker, mailer
> transports, invitation integration, redaction, sensitive-token
> body encryption, and tests are all landed. Status column below has
> been bulk-updated from `todo` to `shipped`.

## Overview

Spec 0010 introduces the transactional email package, capture and provider
transports, durable `email_outbox`, worker, template registry, invitation
integration, and logging redaction rules. The early task files in this directory
predate the approved outbox design; follow the approved spec when they conflict.
Task 07 adds the sensitive token-bearing body requirement needed by 0011.

## Task Order

| # | Task file | Purpose | Dependencies | Status |
|---|-----------|---------|--------------|--------|
| 01 | [01-config-and-env.md](01-config-and-env.md) | Add the email env vars to `config.ts` with validation, plus the `recipientHash` HMAC helper | none | shipped |
| 02 | [02-mailer-interface-and-transports.md](02-mailer-interface-and-transports.md) | Add `Mailer` interface, `smtp.ts` (`nodemailer`) and `capture.ts` transports, mailer factory, retries | 01 | shipped |
| 03 | [03-invitation-email-template.md](03-invitation-email-template.md) | Implement `buildInvitationEmail` template + zod input schema | 02 | shipped |
| 04 | [04-wire-invitation-mutation.md](04-wire-invitation-mutation.md) | Wire `inviteWorkspaceMember` to call the mailer via a thin domain helper; define `emailSent` semantics | 02, 03 | shipped |
| 05 | [05-logging-and-redaction.md](05-logging-and-redaction.md) | Extend the pino redaction list, ensure operation log denylist covers email fields, document the recipient-hash logging shape | 02 | shipped |
| 06 | [06-backend-tests.md](06-backend-tests.md) | Backend unit + integration tests for the mailer, template, retries, and invitation integration | 02–04 | shipped |
| 07 | [07-sensitive-token-outbox.md](07-sensitive-token-outbox.md) | Encrypt or otherwise protect token-bearing rendered outbox bodies so raw URLs are not persisted plaintext | current 0010 outbox, 0011 | shipped |

## Dependency Graph

```
01 config-and-env
   └── 02 mailer-interface-and-transports
         ├── 03 invitation-email-template
         │     └── 04 wire-invitation-mutation
         ├── 05 logging-and-redaction
         └── 06 backend-tests
```

## Suggested Implementation Sequence

1. Land 01 alone — env validation is independent and unblocks every
   transport.
2. Land 02 + 05 together — the transports and logger redaction belong
   in one reviewable slice.
3. Land 03 + 04 together — the template and its consumer pair
   naturally.
4. Land 06 alongside 04 and 05.

Recommended PR cadence: 01 alone; 02 + 05 together; 03 + 04 + 06
together.

## Cross-Spec Dependencies

- **Depends on 0001 core foundation** for the existing invitation
  mutation surface (`inviteWorkspaceMember`).
- **Unblocks 0011 password reset** — 0011 consumes
  `system.forgot_password.v1` and requires task 07 before reset email sending is
  enabled.
- **Unblocks production invitation delivery** for 0006.

## Completion Checklist

- [ ] All six task files written.
- [ ] No new GraphQL surface is introduced.
- [ ] `apps/api/src/modules/mail/` exists with the documented layout.
- [ ] Production startup fails fast when `MAIL_TRANSPORT=smtp` is
  requested but SMTP env vars are missing.
- [ ] Local development defaults to the capture transport without
  opening a network socket.
- [ ] The invitation mutation's `emailSent` field reflects whether
  the transport accepted the message synchronously.
- [ ] The structured logger never receives subject, body, recipient
  address, or provider credentials; only
  `{ template, recipientHash, attempt, durationMs, ok }` reaches it.
- [ ] Transient transport errors retry per the documented bounded
  retry; permanent failures do not retry.
- [ ] Unit + integration coverage lands.
