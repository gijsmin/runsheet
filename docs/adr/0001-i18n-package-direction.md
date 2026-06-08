# ADR 0001: i18n Package Direction

Date: 2026-06-08

## Status

Accepted for current architecture. Migration work is deferred to a dedicated
spec.

## Context

Runsheet currently has two translation stacks:

- `@runsheet/i18n` is the English-only typed dictionary used by the dashboard,
  API-adjacent unsubscribe copy, and transactional email templates.
- `@runsheet/i18n2` is the Paraglide/Inlang package used only by `apps/web` for
  the public marketing site. It has English and Dutch message files.

The package names imply a v1/v2 relationship, but the consumers are intentionally
split by product surface. Moving the dashboard, API-adjacent copy, or email
templates onto Paraglide would touch many imports and product locale behavior.
Renaming either package would also churn nearly every translation consumer.

## Decision

Keep both packages for now and document their ownership clearly:

- `@runsheet/i18n` remains the product-app translation package for dashboard,
  API-adjacent user copy, and email. It stays English-only until a product spec
  defines supported locales, locale selection, fallback rules, and rollout.
- `@runsheet/i18n2` remains the web/marketing localization package for
  `apps/web`, where route localization and Paraglide message modules are already
  integrated.
- Do not add Dutch, runtime locale switching, or Paraglide migration work to the
  dashboard/email stack as incidental refactor cleanup.
- Do not rename the packages inside this refactor. A rename or consolidation
  needs its own migration spec because it is broad, mechanical, and easy to
  mix with behavior changes.

## Consequences

- Orientation docs must describe the split whenever they list packages.
- New dashboard, API-adjacent, and email strings continue to use
  `@runsheet/i18n`.
- New marketing-site strings continue to use `@runsheet/i18n2`.
- Future i18n consolidation should start from a spec that answers product
  questions first, then plans the code migration separately.

## Follow-up Spec Triggers

Create a dedicated i18n spec before any of these changes:

- Adding a supported locale to the dashboard, email, API-facing user copy, or
  account/workspace preferences.
- Introducing runtime locale selection for authenticated users.
- Migrating dashboard/email translations to Paraglide.
- Renaming `@runsheet/i18n` or `@runsheet/i18n2`.
