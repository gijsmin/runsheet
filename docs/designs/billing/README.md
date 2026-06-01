# Billing Designs

These design files are the canonical UI reference for
[docs/specs/0020-billing-and-subscription-mvp.md](../../specs/0020-billing-and-subscription-mvp.md).
The 0020 spec's **Design References** section maps every MVP UI state to a
specific file in this directory.

When a design changes here, update the matching spec entry and any owning
task file in
[docs/tasks/0020-billing-and-subscription-mvp/](../../tasks/0020-billing-and-subscription-mvp/).

> **Typo note.** `change-plan.pro-to-scale.htmk` does **not** exist. An
> earlier draft of 0020 mentioned a `.htmk` typo as a hypothetical
> cleanup. The actual files are `change-plan.pro-to-scale.html` and
> `change-plan.pro-to-scale.mobile.html`, both with matching `.png`
> screenshots. No rename action is needed.

## Scope

- **MVP** — file is implemented in the MVP billing surface. Owning
  spec/task references are listed in **Used by**.
- **Reference / future-marketing** — file is kept as a visual reference
  only. Not part of MVP acceptance. Used by future marketing/public
  pricing work.

## Design inventory

| File | Variant | UI state | Scope | Used by |
| --- | --- | --- | --- | --- |
| `billing-success.html` | Desktop | Billing success — confirmed payment | MVP | Spec §Design References, §Billing Success Return Flow; Task 21 |
| `billing-success.mobile.html` | Mobile | Billing success — confirmed payment | MVP | Task 21 |
| `billing-success.pending-webhook.html` | Desktop | Billing success — pending webhook | MVP | Spec §Billing Success Return Flow; Task 21 |
| `change-plan.free-to-pro.html` | Desktop | Change-plan modal — Free → Pro | MVP | Spec §Change-Plan Modal; Task 20 |
| `change-plan.pro-to-scale.html` | Desktop | Change-plan modal — Pro → Scale (upgrade) | MVP | Spec §Change-Plan Modal; Task 20; Task 22 |
| `change-plan.pro-to-scale.mobile.html` | Mobile | Change-plan modal — Pro → Scale (upgrade) | MVP | Task 20 |
| `change-plan.pro-to-free.html` | Desktop | Change-plan modal — Pro → Free (scheduled downgrade) | MVP | Spec §Change-Plan Modal; Task 20 |
| `change-plan.pro-to-free.mobile.html` | Mobile | Change-plan modal — Pro → Free (scheduled downgrade) | MVP | Task 20 |
| `change-plan.pro-to-enterprise.html` | Desktop | Change-plan modal — Pro → Enterprise (contact only) | Reference / future-marketing | Superseded by footer "Need custom limits?" link — Enterprise is no longer a selectable row in the change-plan modal. |
| `current-plan.free.limits-reaching.html` | Desktop | Billing settings — Free, limits-reaching banner | MVP | Spec §UI State Catalog; Task 15 |
| `current-plan.free.mobile.html` | Mobile | Billing settings — Free | MVP | Spec §UI State Catalog; Task 15 |
| `current-plan.loading.html` | Desktop | Billing settings — Loading skeleton | MVP | Spec §Loading State; Task 15 |
| `current-plan.pro-yearly.html` | Desktop | Billing settings — Active Pro yearly | MVP | Spec §UI State Catalog; Task 15 |
| `current-plan.pro-yearly.mobile.html` | Mobile | Billing settings — Active Pro yearly | MVP | Task 15 |
| `current-plan.scale-yearly.html` | Desktop | Billing settings — Active Scale yearly | MVP | Spec §UI State Catalog; Task 15 |
| `current-plan.scale-yearly.mobile.html` | Mobile | Billing settings — Active Scale yearly | MVP | Task 15 |
| `current-plan.pro.overdue.html` | Desktop | Billing settings — Past due banner + failed-invoice row | MVP | Spec §UI State Catalog; Task 15 |
| `current-plan.pro.overlimit.html` | Desktop | Billing settings — Over-limit display (0020 displays; 0022 enforces) | MVP | Spec §Over-Limit Display Semantics; Task 15 |
| `current-plan.readonly.html` | Desktop | Billing settings — Read-only viewer (actions disabled) | MVP | Spec §Read-Only State; Task 15 |
| `current-plan.stripe-portal-retry-open.html` | Desktop | Billing settings — Stripe portal session-create error / retry | MVP | Spec §UI State Catalog; Task 15 |
| `plans-pricing.current-pro-yearly.html` | Desktop | Plans & pricing — authenticated, current Pro yearly | MVP | Spec §Design References; Task 14 |
| `plans-pricing.current-pro-yearly.mobile.html` | Mobile | Plans & pricing — authenticated, current Pro yearly | MVP | Task 14 |
| `plans-pricing.html` | Desktop | Plans & pricing — public/unauthenticated, no current plan | Reference / future-marketing | Spec §Future; not in MVP acceptance |
| `plans-pricing.mobile.html` | Mobile | Plans & pricing — public/unauthenticated, no current plan | Reference / future-marketing | Spec §Future; not in MVP acceptance |
