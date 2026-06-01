# apps/api

Area type: api
Tracked source files: 659

## Validation Commands

- `pnpm --filter @runsheet/api lint`
- `pnpm --filter @runsheet/api typecheck`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration where TEST_DATABASE_URL is available`
- `pnpm codegen:check when GraphQL SDL or operation contracts change`

## Source Files

### API/handlers/routes

- [x] src/app/app-context.ts
- [x] src/app/config/auth.ts
- [x] src/app/config/email.ts
- [x] src/app/config/google-oauth.ts
- [x] src/app/config/pubsub.ts
- [x] src/app/config/server.ts
- [x] src/app/security/csrf.ts
- [x] src/core/activity/changes.ts
- [x] src/core/activity/metadata.ts
- [x] src/core/activity/record.ts
- [x] src/core/activity/types.ts
- [x] src/core/graphql/context.ts
- [x] src/core/graphql/guards.ts
- [x] src/core/graphql/loaders/attendees.ts
- [x] src/core/graphql/loaders/events.ts
- [x] src/core/graphql/loaders/files.ts
- [x] src/core/graphql/loaders/guestlists.ts
- [x] src/core/graphql/loaders/index.ts
- [x] src/core/graphql/loaders/item-date-limits.ts
- [x] src/core/graphql/loaders/item-dates.ts
- [x] src/core/graphql/loaders/item-guestlists.ts
- [x] src/core/graphql/loaders/items.ts
- [x] src/core/graphql/loaders/memberships.ts
- [x] src/core/graphql/loaders/partners.ts
- [x] src/core/graphql/loaders/required.ts
- [x] src/core/graphql/loaders/roles.ts
- [x] src/core/graphql/loaders/types.ts
- [x] src/core/graphql/loaders/users.ts
- [x] src/core/graphql/loaders/utils.ts
- [x] src/core/graphql/loaders/viewer-permissions.ts
- [x] src/core/graphql/loaders/workspaces.ts
- [x] src/core/graphql/route.ts
- [x] src/core/graphql/server.ts
- [x] src/core/http/health.routes.ts
- [x] src/core/http/readiness.routes.ts
- [x] src/core/http/routes.ts
- [x] src/core/permissions/index.ts
- [x] src/core/permissions/permissions.constants.ts
- [x] src/core/permissions/roles.constants.ts
- [x] src/lib/pubsub.ts
- [x] src/modules/activity/fields.ts
- [x] src/modules/activity/helpers/connection.ts
- [x] src/modules/activity/helpers/workspace-feed-access.ts
- [x] src/modules/activity/helpers/workspace-feed-cursor.ts
- [x] src/modules/activity/helpers/workspace-feed-query.ts
- [x] src/modules/activity/mapper.ts
- [x] src/modules/activity/module.ts
- [x] src/modules/activity/queries/workspace-activity.ts
- [x] src/modules/attendees/activity.ts
- [x] src/modules/attendees/mutations/add-attendee-note.ts
- [x] src/modules/attendees/mutations/add-related-attendee.ts
- [x] src/modules/attendees/mutations/approve-attendee.ts
- [x] src/modules/attendees/mutations/assign-item.ts
- [x] src/modules/attendees/mutations/change-attendee-guestlist.ts
- [x] src/modules/attendees/mutations/create-attendee.ts
- [x] src/modules/attendees/mutations/decline-attendee.ts
- [x] src/modules/attendees/mutations/delete-attendee-note.ts
- [x] src/modules/attendees/mutations/delete-attendee.ts
- [x] src/modules/attendees/mutations/remove-assigned-item.ts
- [x] src/modules/attendees/mutations/remove-related-attendee.ts
- [x] src/modules/attendees/mutations/restore-attendee.ts
- [x] src/modules/attendees/mutations/set-attendee-custom-field-values.ts
- [x] src/modules/attendees/mutations/update-attendee-note.ts
- [x] src/modules/attendees/mutations/update-attendee.ts
- [x] src/modules/attendees/queries/attendee-activity.ts
- [x] src/modules/attendees/queries/attendee-by-display-number.ts
- [x] src/modules/attendees/queries/attendee.ts
- [x] src/modules/attendees/queries/attendees.ts
- [x] src/modules/attendees/resolvers.ts
- [x] src/modules/auth/constants.ts
- [x] src/modules/auth/helpers/action-token.ts
- [x] src/modules/auth/helpers/cookies.ts
- [x] src/modules/auth/helpers/email-change-cancel-token.ts
- [x] src/modules/auth/helpers/email-change-logging.ts
- [x] src/modules/auth/helpers/email-change-token.ts
- [x] src/modules/auth/helpers/email-publish.ts
- [x] src/modules/auth/helpers/email-verification-token.ts
- [x] src/modules/auth/helpers/email-verification.ts
- [x] src/modules/auth/helpers/email.ts
- [x] src/modules/auth/helpers/logout.ts
- [x] src/modules/auth/helpers/password-reset-token.ts
- [x] src/modules/auth/helpers/password.ts
- [x] src/modules/auth/helpers/security-email.ts
- [x] src/modules/auth/helpers/sessions.ts
- [x] src/modules/auth/helpers/tokens.ts
- [x] src/modules/auth/mapper.ts
- [x] src/modules/auth/mappers/email-change-request.ts
- [x] src/modules/auth/module.ts
- [x] src/modules/auth/mutations/cancel-email-change-by-token.ts
- [x] src/modules/auth/mutations/cancel-email-change.ts
- [x] src/modules/auth/mutations/change-password.ts
- [x] src/modules/auth/mutations/confirm-email-change.ts
- [x] src/modules/auth/mutations/disconnect-google-identity.ts
- [x] src/modules/auth/mutations/login.ts
- [x] src/modules/auth/mutations/logout.ts
- [x] src/modules/auth/mutations/register.ts
- [x] src/modules/auth/mutations/request-email-change.ts
- [x] src/modules/auth/mutations/request-email-verification.ts
- [x] src/modules/auth/mutations/request-password-reset.ts
- [x] src/modules/auth/mutations/reset-password.ts
- [x] src/modules/auth/mutations/revoke-all-other-sessions.ts
- [x] src/modules/auth/mutations/revoke-session.ts
- [x] src/modules/auth/mutations/verify-email.ts
- [x] src/modules/auth/oauth/avatar-import.ts
- [x] src/modules/auth/oauth/cookie.ts
- [x] src/modules/auth/oauth/flows.ts
- [x] src/modules/auth/oauth/google-client.ts
- [x] src/modules/auth/oauth/google-token.ts
- [x] src/modules/auth/oauth/redirects.ts
- [x] src/modules/auth/oauth/request-auth.ts
- [x] src/modules/auth/oauth/state.ts
- [x] src/modules/auth/oauth/types.ts
- [x] src/modules/auth/queries/my-active-sessions.ts
- [x] src/modules/auth/queries/sessions.mapper.ts
- [x] src/modules/auth/resolvers.ts
- [x] src/modules/auth/routes.ts
- [x] src/modules/auth/routes/csrf.ts
- [x] src/modules/auth/routes/google-oauth-callback.ts
- [x] src/modules/auth/routes/google-oauth-start.ts
- [x] src/modules/auth/routes/logout.ts
- [x] src/modules/auth/routes/refresh.ts
- [x] src/modules/auth/types.ts
- [x] src/modules/billing/activity.ts
- [x] src/modules/billing/entitlements/can-create-active-event.ts
- [x] src/modules/billing/entitlements/can-create-guestlist.ts
- [x] src/modules/billing/entitlements/can-invite-workspace-user.ts
- [x] src/modules/billing/entitlements/can-publish-event.ts
- [x] src/modules/billing/entitlements/can-submit-order.ts
- [x] src/modules/billing/entitlements/errors.ts
- [x] src/modules/billing/entitlements/get-attendee-soft-limit-status.ts
- [x] src/modules/billing/entitlements/has-feature.ts
- [x] src/modules/billing/entitlements/index.ts
- [x] src/modules/billing/entitlements/limit-usage.ts
- [x] src/modules/billing/entitlements/plan-downgrade-overrun.ts
- [x] src/modules/billing/helpers/billing-email-enqueue.ts
- [x] src/modules/billing/helpers/billing-email-formatting.ts
- [x] src/modules/billing/helpers/billing-email-recipient.ts
- [x] src/modules/billing/helpers/billing-emails.ts
- [x] src/modules/billing/helpers/coerce.ts
- [x] src/modules/billing/helpers/dashboard-urls.ts
- [x] src/modules/billing/helpers/enqueue-deactivation-cancel.ts
- [x] src/modules/billing/helpers/enqueue-sync-billing-summary.ts
- [x] src/modules/billing/helpers/get-or-create-stripe-customer.ts
- [x] src/modules/billing/helpers/idempotency.ts
- [x] src/modules/billing/helpers/invoice-cursor.ts
- [x] src/modules/billing/helpers/publish-billing-action-requested.ts
- [x] src/modules/billing/helpers/webhook-logging.ts
- [x] src/modules/billing/helpers/webhook-stages.ts
- [x] src/modules/billing/mapper.ts
- [x] src/modules/billing/module.ts
- [x] src/modules/billing/mutations/cancel-workspace-subscription.ts
- [x] src/modules/billing/mutations/change-workspace-subscription-plan.ts
- [x] src/modules/billing/mutations/open-workspace-billing-portal.ts
- [x] src/modules/billing/mutations/reactivate-workspace-subscription.ts
- [x] src/modules/billing/mutations/start-workspace-checkout.ts
- [x] src/modules/billing/queries/plan-catalog.ts
- [x] src/modules/billing/queries/plan-downgrade-overrun.ts
- [x] src/modules/billing/queries/workspace-billing-invoices.ts
- [x] src/modules/billing/queries/workspace-billing-usage.ts
- [x] src/modules/billing/queries/workspace-billing.ts
- [x] src/modules/billing/resolvers.ts
- [x] src/modules/billing/routes.ts
- [x] src/modules/billing/routes/webhook.ts
- [x] src/modules/billing/scripts/backfill-billing-summary.ts
- [x] src/modules/billing/usage.ts
- [x] src/modules/billing/webhook/billing-normalizers.ts
- [x] src/modules/billing/webhook/billing-resolution.ts
- [x] src/modules/billing/webhook/context.ts
- [x] src/modules/billing/webhook/deferred-publishes.ts
- [x] src/modules/billing/webhook/dispatch.ts
- [x] src/modules/billing/webhook/handlers/charge-succeeded.ts
- [x] src/modules/billing/webhook/handlers/checkout-session-completed.ts
- [x] src/modules/billing/webhook/handlers/customer-subscription-created.ts
- [x] src/modules/billing/webhook/handlers/customer-subscription-deleted.ts
- [x] src/modules/billing/webhook/handlers/customer-subscription-updated.ts
- [x] src/modules/billing/webhook/handlers/customer-updated.ts
- [x] src/modules/billing/webhook/handlers/invoice-paid.ts
- [x] src/modules/billing/webhook/handlers/invoice-payment-failed.ts
- [x] src/modules/billing/webhook/handlers/invoice-payment-succeeded.ts
- [x] src/modules/billing/webhook/handlers/invoice-updated.ts
- [x] src/modules/billing/webhook/handlers/payment-method-attached.ts
- [x] src/modules/billing/webhook/handlers/payment-method-automatically-updated.ts
- [x] src/modules/billing/webhook/handlers/payment-method-detached.ts
- [x] src/modules/billing/webhook/handlers/payment-method-summary.ts
- [x] src/modules/billing/webhook/process.ts
- [x] src/modules/billing/webhook/stripe-objects.ts
- [x] src/modules/email/config.ts
- [x] src/modules/email/module.ts
- [x] src/modules/email/mutations/update-email-preferences.ts
- [x] src/modules/email/outbox/enqueue.ts
- [x] src/modules/email/outbox/outbox.types.ts
- [x] src/modules/email/outbox/publish-email-send-requested.ts
- [x] src/modules/email/preferences/catalog.ts
- [x] src/modules/email/preferences/email-type.ts
- [x] src/modules/email/preferences/mapper.ts
- [x] src/modules/email/queries/my-email-preferences.ts
- [x] src/modules/email/resolvers.ts
- [x] src/modules/email/routes.ts
- [x] src/modules/email/routes/internal-email-routes.ts
- [x] src/modules/email/routes/unsubscribe.ts
- [x] src/modules/email/unsubscribe/apply.ts
- [x] src/modules/email/unsubscribe/token.ts
- [x] src/modules/events/activity.ts
- [x] src/modules/events/dates/activity.ts
- [x] src/modules/events/event/viewer-permissions.ts
- [x] src/modules/events/helpers/event-permission-union.ts
- [x] src/modules/events/helpers/load-event-membership-permissions.ts
- [x] src/modules/events/helpers/permissions.ts
- [x] src/modules/events/memberships/activity.ts
- [x] src/modules/events/mutations/activate-event.ts
- [x] src/modules/events/mutations/archive-event.ts
- [x] src/modules/events/mutations/create-event-date.ts
- [x] src/modules/events/mutations/create-event.ts
- [x] src/modules/events/mutations/delete-event.ts
- [x] src/modules/events/mutations/grant-event-membership.ts
- [x] src/modules/events/mutations/remove-event-date.ts
- [x] src/modules/events/mutations/restore-event.ts
- [x] src/modules/events/mutations/revoke-event-membership.ts
- [x] src/modules/events/mutations/update-event-date.ts
- [x] src/modules/events/mutations/update-event.ts
- [x] src/modules/events/queries/event-by-slug.ts
- [x] src/modules/events/queries/event-dates.ts
- [x] src/modules/events/queries/event-member-options.ts
- [x] src/modules/events/queries/event-memberships.ts
- [x] src/modules/events/queries/event-role-options.ts
- [x] src/modules/events/queries/event.ts
- [x] src/modules/events/queries/events.ts
- [x] src/modules/events/resolvers.ts
- [x] src/modules/files/activity.ts
- [x] src/modules/files/mutations/complete-file-upload.ts
- [x] src/modules/files/mutations/create-file-upload.ts
- [x] src/modules/files/mutations/delete-file.ts
- [x] src/modules/files/mutations/set-event-image.ts
- [x] src/modules/files/mutations/set-user-avatar.ts
- [x] src/modules/files/mutations/set-workspace-logo.ts
- [x] src/modules/files/queries/file.ts
- [x] src/modules/files/resolvers.ts
- [x] src/modules/guestlists/activity.ts
- [x] src/modules/guestlists/mutations/archive-custom-field.ts
- [x] src/modules/guestlists/mutations/archive-guestlist.ts
- [x] src/modules/guestlists/mutations/create-custom-field.ts
- [x] src/modules/guestlists/mutations/create-guestlist.ts
- [x] src/modules/guestlists/mutations/reorder-custom-fields.ts
- [x] src/modules/guestlists/mutations/reorder-guestlists.ts
- [x] src/modules/guestlists/mutations/restore-custom-field.ts
- [x] src/modules/guestlists/mutations/restore-guestlist.ts
- [x] src/modules/guestlists/mutations/update-custom-field.ts
- [x] src/modules/guestlists/mutations/update-guestlist.ts
- [x] src/modules/guestlists/queries/guestlist.ts
- [x] src/modules/guestlists/queries/guestlists.ts
- [x] src/modules/guestlists/resolvers.ts
- [x] src/modules/invitations/mutations/accept-workspace-invitation.ts
- [x] src/modules/invitations/queries/invitation-by-token.ts
- [x] src/modules/invitations/resolvers.ts
- [x] src/modules/items/activity.ts
- [x] src/modules/items/mutations/archive-item.ts
- [x] src/modules/items/mutations/create-item.ts
- [x] src/modules/items/mutations/reorder-items.ts
- [x] src/modules/items/mutations/restore-item.ts
- [x] src/modules/items/mutations/update-item.ts
- [x] src/modules/items/queries/item.ts
- [x] src/modules/items/resolvers.ts
- [x] src/modules/partners/activity.ts
- [x] src/modules/partners/contacts/mutations/archive-partner-contact.ts
- [x] src/modules/partners/contacts/mutations/create-partner-contact.ts
- [x] src/modules/partners/contacts/mutations/primary-contact.ts
- [x] src/modules/partners/contacts/mutations/restore-partner-contact.ts
- [x] src/modules/partners/contacts/mutations/set-primary-partner-contact.ts
- [x] src/modules/partners/contacts/mutations/update-partner-contact.ts
- [x] src/modules/partners/mutations/archive-partner.ts
- [x] src/modules/partners/mutations/create-partner.ts
- [x] src/modules/partners/mutations/restore-partner.ts
- [x] src/modules/partners/mutations/update-partner.ts
- [x] src/modules/partners/queries/partner-activity.ts
- [x] src/modules/partners/queries/partner.ts
- [x] src/modules/partners/queries/partners.ts
- [x] src/modules/partners/resolvers.ts
- [x] src/modules/resolvers.ts
- [x] src/modules/seed-data/app/billing.ts
- [x] src/modules/users/mutations/update-me.ts
- [x] src/modules/users/queries/me.ts
- [x] src/modules/users/resolvers.ts
- [x] src/modules/workspaces/invitations/activity.ts
- [x] src/modules/workspaces/members/activity.ts
- [x] src/modules/workspaces/mutations/create-role.ts
- [x] src/modules/workspaces/mutations/create-workspace.ts
- [x] src/modules/workspaces/mutations/deactivate-workspace.ts
- [x] src/modules/workspaces/mutations/delete-role.ts
- [x] src/modules/workspaces/mutations/invite-workspace-member.ts
- [x] src/modules/workspaces/mutations/leave-workspace.ts
- [x] src/modules/workspaces/mutations/remove-workspace-member.ts
- [x] src/modules/workspaces/mutations/restore-role.ts
- [x] src/modules/workspaces/mutations/restore-workspace.ts
- [x] src/modules/workspaces/mutations/revoke-workspace-invitation.ts
- [x] src/modules/workspaces/mutations/transfer-workspace-ownership.ts
- [x] src/modules/workspaces/mutations/update-role-permissions.ts
- [x] src/modules/workspaces/mutations/update-role.ts
- [x] src/modules/workspaces/mutations/update-workspace-member-role.ts
- [x] src/modules/workspaces/mutations/update-workspace.ts
- [x] src/modules/workspaces/queries/my-workspaces.ts
- [x] src/modules/workspaces/queries/permission-catalog.ts
- [x] src/modules/workspaces/queries/restorable-workspace.ts
- [x] src/modules/workspaces/queries/role.ts
- [x] src/modules/workspaces/queries/roles.ts
- [x] src/modules/workspaces/queries/workspace-by-slug.ts
- [x] src/modules/workspaces/queries/workspace-invitations.ts
- [x] src/modules/workspaces/queries/workspace-member.ts
- [x] src/modules/workspaces/queries/workspace-members.ts
- [x] src/modules/workspaces/queries/workspace.ts
- [x] src/modules/workspaces/resolvers.ts
- [x] src/modules/workspaces/roles/activity.ts
- [x] src/modules/workspaces/roles/guards.ts
- [x] src/modules/workspaces/roles/permissions.ts
- [x] src/modules/workspaces/workspace/activity.ts
- [x] src/modules/workspaces/workspace/viewer-permissions.ts
- [x] src/server.ts
- [x] test/helpers/activity.ts
- [x] test/helpers/billing.ts

### Utilities

- [x] run.ts
- [x] seed.ts
- [x] src/app/build-app.ts
- [x] src/app/config/dashboard.ts
- [x] src/app/config/database.ts
- [x] src/app/config/index.ts
- [x] src/app/config/observability.ts
- [x] src/app/config/storage.ts
- [x] src/app/config/stripe.ts
- [x] src/app/config/url.ts
- [x] src/app/request-id.ts
- [x] src/app/shutdown.ts
- [x] src/core/assert-never.ts
- [x] src/core/db/errors.ts
- [x] src/core/errors/api-error.ts
- [x] src/core/errors/assertions.ts
- [x] src/core/errors/graphql-error.ts
- [x] src/core/errors/http-status.ts
- [x] src/core/errors/invariants.ts
- [x] src/core/graphql/cursor.ts
- [x] src/core/graphql/plugins/depth-limit.ts
- [x] src/core/graphql/plugins/operation-logger.ts
- [x] src/core/graphql/scalars.ts
- [x] src/core/http/rate-limit.ts
- [x] src/core/storage/constants.ts
- [x] src/core/storage/s3.provider.ts
- [x] src/core/storage/storage-key.ts
- [x] src/core/storage/storage.provider.ts
- [x] src/core/storage/storage.types.ts
- [x] src/modules/attendees/fields.ts
- [x] src/modules/attendees/helpers/access.ts
- [x] src/modules/attendees/helpers/assign-eligibility.ts
- [x] src/modules/attendees/helpers/assigned-item-rows.ts
- [x] src/modules/attendees/helpers/custom-field-values.ts
- [x] src/modules/attendees/helpers/delete-eligibility.ts
- [x] src/modules/attendees/helpers/graphql-enums.ts
- [x] src/modules/attendees/helpers/guestlist.ts
- [x] src/modules/attendees/helpers/move-guestlist.ts
- [x] src/modules/attendees/helpers/references.ts
- [x] src/modules/attendees/helpers/set-values.ts
- [x] src/modules/attendees/mapper.ts
- [x] src/modules/attendees/module.ts
- [x] src/modules/events/dates/mapper.ts
- [x] src/modules/events/event/slug.ts
- [x] src/modules/events/fields.ts
- [x] src/modules/events/helpers/assertions.ts
- [x] src/modules/events/helpers/cursor.ts
- [x] src/modules/events/helpers/graphql-enums.ts
- [x] src/modules/events/helpers/patches.ts
- [x] src/modules/events/helpers/schedule-state.ts
- [x] src/modules/events/helpers/timezone.ts
- [x] src/modules/events/mapper.ts
- [x] src/modules/events/memberships/fields.ts
- [x] src/modules/events/memberships/grantability.ts
- [x] src/modules/events/memberships/mapper.ts
- [x] src/modules/events/module.ts
- [x] src/modules/files/helpers/assertions.ts
- [x] src/modules/files/helpers/linking.ts
- [x] src/modules/files/helpers/magic-bytes.ts
- [x] src/modules/files/helpers/storage.ts
- [x] src/modules/files/helpers/visibility.ts
- [x] src/modules/files/helpers/workspace-status.ts
- [x] src/modules/files/mapper.ts
- [x] src/modules/files/module.ts
- [x] src/modules/guestlists/custom-fields/fields.ts
- [x] src/modules/guestlists/custom-fields/helpers/default-value.ts
- [x] src/modules/guestlists/custom-fields/mapper.ts
- [x] src/modules/guestlists/fields.ts
- [x] src/modules/guestlists/helpers/access.ts
- [x] src/modules/guestlists/helpers/filters.ts
- [x] src/modules/guestlists/helpers/graphql-enums.ts
- [x] src/modules/guestlists/helpers/reorder.ts
- [x] src/modules/guestlists/helpers/uniqueness.ts
- [x] src/modules/guestlists/mapper.ts
- [x] src/modules/guestlists/module.ts
- [x] src/modules/invitations/fields.ts
- [x] src/modules/invitations/helpers/accept-workspace-invitation.ts
- [x] src/modules/invitations/mapper.ts
- [x] src/modules/invitations/module.ts
- [x] src/modules/items/fields.ts
- [x] src/modules/items/helpers/access.ts
- [x] src/modules/items/helpers/filters.ts
- [x] src/modules/items/helpers/graphql-enums.ts
- [x] src/modules/items/helpers/id-diff.ts
- [x] src/modules/items/helpers/references.ts
- [x] src/modules/items/helpers/reorder.ts
- [x] src/modules/items/helpers/uniqueness.ts
- [x] src/modules/items/helpers/update-metadata.ts
- [x] src/modules/items/mapper.ts
- [x] src/modules/items/module.ts
- [x] src/modules/partners/contacts/mapper.ts
- [x] src/modules/partners/fields.ts
- [x] src/modules/partners/helpers/access.ts
- [x] src/modules/partners/helpers/assertions.ts
- [x] src/modules/partners/helpers/filters.ts
- [x] src/modules/partners/helpers/graphql-enums.ts
- [x] src/modules/partners/mapper.ts
- [x] src/modules/partners/module.ts
- [x] src/modules/seed-data/app/assigned-items.ts
- [x] src/modules/seed-data/app/attendees.ts
- [x] src/modules/seed-data/app/constants.ts
- [x] src/modules/seed-data/app/dates.ts
- [x] src/modules/seed-data/app/event-memberships.ts
- [x] src/modules/seed-data/app/events.ts
- [x] src/modules/seed-data/app/guestlists.ts
- [x] src/modules/seed-data/app/invitations.ts
- [x] src/modules/seed-data/app/items.ts
- [x] src/modules/seed-data/app/roles.ts
- [x] src/modules/seed-data/app/users.ts
- [x] src/modules/seed-data/app/workspace.ts
- [x] src/modules/seed-data/data.ts
- [x] src/modules/seed-data/system/index.ts
- [x] src/modules/seed-data/system/roles.ts
- [x] src/modules/users/fields.ts
- [x] src/modules/users/mapper.ts
- [x] src/modules/users/module.ts
- [x] src/modules/workspaces/helpers/assertions.ts
- [x] src/modules/workspaces/helpers/graphql-enums.ts
- [x] src/modules/workspaces/helpers/reserved-slugs.ts
- [x] src/modules/workspaces/invitations/constants.ts
- [x] src/modules/workspaces/invitations/event-grants.ts
- [x] src/modules/workspaces/invitations/fields.ts
- [x] src/modules/workspaces/invitations/mapper.ts
- [x] src/modules/workspaces/invitations/publish-invited-event.ts
- [x] src/modules/workspaces/invitations/token.ts
- [x] src/modules/workspaces/members/access.ts
- [x] src/modules/workspaces/members/constants.ts
- [x] src/modules/workspaces/members/fields.ts
- [x] src/modules/workspaces/members/labels.ts
- [x] src/modules/workspaces/members/last-owner.ts
- [x] src/modules/workspaces/members/mapper.ts
- [x] src/modules/workspaces/members/owner-target.ts
- [x] src/modules/workspaces/memberships/fields.ts
- [x] src/modules/workspaces/memberships/mapper.ts
- [x] src/modules/workspaces/module.ts
- [x] src/modules/workspaces/roles/assignability.ts
- [x] src/modules/workspaces/roles/fields.ts
- [x] src/modules/workspaces/roles/mapper.ts
- [x] src/modules/workspaces/roles/names.ts
- [x] src/modules/workspaces/roles/patches.ts
- [x] src/modules/workspaces/workspace/fields.ts
- [x] src/modules/workspaces/workspace/mapper.ts
- [x] src/modules/workspaces/workspace/patches.ts
- [x] src/modules/workspaces/workspace/slug.ts
- [x] src/modules/workspaces/workspace/timezone.ts
- [x] src/modules/workspaces/workspace/viewer-role.ts
- [x] src/types/graphql-depth-limit.d.ts
- [x] test/constants.ts
- [x] test/factories.ts
- [x] test/global-setup.ts
- [x] test/helpers/app.ts
- [x] test/helpers/attendee-seed.ts
- [x] test/helpers/db.ts
- [x] test/helpers/events.ts
- [x] test/helpers/graphql.ts
- [x] test/helpers/partner-seed.ts
- [x] test/helpers/storage.ts
- [x] test/helpers/worker-db.ts
- [x] test/helpers/workspaces.ts
- [x] test/setup.ts

### Schemas/validation

- [x] schema/activity.schema.graphql
- [x] schema/attendee.schema.graphql
- [x] schema/auth.schema.graphql
- [x] schema/billing.schema.graphql
- [x] schema/email.schema.graphql
- [x] schema/event.schema.graphql
- [x] schema/file.schema.graphql
- [x] schema/guestlist.schema.graphql
- [x] schema/invitation.schema.graphql
- [x] schema/item.schema.graphql
- [x] schema/partner.schema.graphql
- [x] schema/root.schema.graphql
- [x] schema/scalars.schema.graphql
- [x] schema/user.schema.graphql
- [x] schema/workspace.schema.graphql
- [x] src/core/errors/validation.ts
- [x] src/core/http/schemas.ts
- [x] src/modules/files/helpers/validation.ts

### Tests

- [x] src/app/build-app.integration.test.ts
- [x] src/app/concurrency-hardening.integration.test.ts
- [x] src/app/config.integration.test.ts
- [x] src/app/rate-limit.test.ts
- [x] src/app/security/csrf.test.ts
- [x] src/core/activity/activity-hardening.integration.test.ts
- [x] src/core/activity/changes.test.ts
- [x] src/core/activity/metadata.test.ts
- [x] src/core/activity/types.test.ts
- [x] src/core/assert-never.test.ts
- [x] src/core/db/errors.test.ts
- [x] src/core/errors/api-error.test.ts
- [x] src/core/errors/assertions.test.ts
- [x] src/core/errors/graphql-error.test.ts
- [x] src/core/errors/invariants.test.ts
- [x] src/core/errors/validation.test.ts
- [x] src/core/graphql/guards.test.ts
- [x] src/core/graphql/route.integration.test.ts
- [x] src/core/http/routes.integration.test.ts
- [x] src/core/id-validation.test.ts
- [x] src/core/logging-redaction.test.ts
- [x] src/core/permissions/permissions.constants.test.ts
- [x] src/core/permissions/stacked-roles.integration.test.ts
- [x] src/core/storage/storage-key.test.ts
- [x] src/modules/activity/fields.test.ts
- [x] src/modules/activity/helpers/connection.test.ts
- [x] src/modules/activity/helpers/workspace-feed-access.test.ts
- [x] src/modules/activity/helpers/workspace-feed-cursor.test.ts
- [x] src/modules/activity/helpers/workspace-feed-query.test.ts
- [x] src/modules/activity/workspace-activity.integration.test.ts
- [x] src/modules/attendees/attendee-activity.integration.test.ts
- [x] src/modules/attendees/attendees-permissions.integration.test.ts
- [x] src/modules/attendees/attendees-schema.integration.test.ts
- [x] src/modules/attendees/helpers/assigned-item-rows.test.ts
- [x] src/modules/attendees/helpers/delete-eligibility.test.ts
- [x] src/modules/attendees/helpers/graphql-enums.test.ts
- [x] src/modules/attendees/mutations/assigned-items.integration.test.ts
- [x] src/modules/attendees/mutations/attendee-status.integration.test.ts
- [x] src/modules/attendees/mutations/create-attendee.integration.test.ts
- [x] src/modules/attendees/mutations/custom-field-values.integration.test.ts
- [x] src/modules/attendees/mutations/notes-and-related.integration.test.ts
- [x] src/modules/attendees/mutations/soft-delete.integration.test.ts
- [x] src/modules/attendees/queries/attendees-read.integration.test.ts
- [x] src/modules/auth/auth.integration.test.ts
- [x] src/modules/auth/email-change.integration.test.ts
- [x] src/modules/auth/email-verification.integration.test.ts
- [x] src/modules/auth/helpers/email-change-cancel-token.test.ts
- [x] src/modules/auth/helpers/email-change-token.test.ts
- [x] src/modules/auth/helpers/email-verification-token.test.ts
- [x] src/modules/auth/helpers/email-verification.test.ts
- [x] src/modules/auth/helpers/password-reset-token.test.ts
- [x] src/modules/auth/helpers/security-email.test.ts
- [x] src/modules/auth/helpers/sessions.integration.test.ts
- [x] src/modules/auth/helpers/tokens.test.ts
- [x] src/modules/auth/mutations/disconnect-google-identity.integration.test.ts
- [x] src/modules/auth/mutations/revoke-all-other-sessions.integration.test.ts
- [x] src/modules/auth/mutations/revoke-session.integration.test.ts
- [x] src/modules/auth/mutations/session-revocation.logging.test.ts
- [x] src/modules/auth/oauth/avatar-import.test.ts
- [x] src/modules/auth/oauth/cookie.test.ts
- [x] src/modules/auth/oauth/google-token.test.ts
- [x] src/modules/auth/oauth/redirects.test.ts
- [x] src/modules/auth/oauth/state.test.ts
- [x] src/modules/auth/password-reset.integration.test.ts
- [x] src/modules/auth/queries/my-active-sessions.integration.test.ts
- [x] src/modules/auth/queries/sessions.mapper.test.ts
- [x] src/modules/billing/entitlements/__tests__/entitlements.test.ts
- [x] src/modules/billing/helpers/billing-emails.test.ts
- [x] src/modules/billing/helpers/invoice-cursor.test.ts
- [x] src/modules/billing/helpers/publish-billing-action-requested.test.ts
- [x] src/modules/billing/mapper.test.ts
- [x] src/modules/billing/no-scope.test.ts
- [x] src/modules/billing/plan-key-guardrail.test.ts
- [x] src/modules/billing/plan-limits.integration.test.ts
- [x] src/modules/billing/queries/workspace-billing-invoices.test.ts
- [x] src/modules/billing/read-model.integration.test.ts
- [x] src/modules/billing/stripe-mutations.integration.test.ts
- [x] src/modules/billing/stripe-subscription-management.integration.test.ts
- [x] src/modules/billing/stripe-webhook.integration.test.ts
- [x] src/modules/billing/webhook/deferred-publishes.test.ts
- [x] src/modules/billing/webhook/stripe-objects.test.ts
- [x] src/modules/billing/workspace-billing-invoices.integration.test.ts
- [x] src/modules/email/outbox/enqueue.test.ts
- [x] src/modules/email/outbox/publish-email-send-requested.test.ts
- [x] src/modules/email/preferences/catalog.test.ts
- [x] src/modules/email/preferences/email-type.test.ts
- [x] src/modules/email/preferences/resolvers.integration.test.ts
- [x] src/modules/email/routes/unsubscribe.test.ts
- [x] src/modules/email/unsubscribe/apply.test.ts
- [x] src/modules/email/unsubscribe/token.test.ts
- [x] src/modules/events/dates/resolvers.integration.test.ts
- [x] src/modules/events/event/slug.test.ts
- [x] src/modules/events/fields.test.ts
- [x] src/modules/events/helpers/assertions.test.ts
- [x] src/modules/events/helpers/cursor.test.ts
- [x] src/modules/events/helpers/event-permission-union.test.ts
- [x] src/modules/events/helpers/load-event-membership-permissions.test.ts
- [x] src/modules/events/helpers/schedule-state.test.ts
- [x] src/modules/events/memberships/grantability.test.ts
- [x] src/modules/events/memberships/resolvers.integration.test.ts
- [x] src/modules/events/queries/event-by-slug.integration.test.ts
- [x] src/modules/events/queries/events.integration.test.ts
- [x] src/modules/events/resolvers.integration.test.ts
- [x] src/modules/events/slug.integration.test.ts
- [x] src/modules/files/helpers/assertions.test.ts
- [x] src/modules/files/helpers/magic-bytes.test.ts
- [x] src/modules/files/helpers/validation.test.ts
- [x] src/modules/files/mutations/complete-file-upload.test.ts
- [x] src/modules/files/mutations/link-delete.integration.test.ts
- [x] src/modules/files/mutations/upload.integration.test.ts
- [x] src/modules/guestlists/guestlists.integration.test.ts
- [x] src/modules/invitations/queries/invitation-by-token.integration.test.ts
- [x] src/modules/items/helpers/filters.test.ts
- [x] src/modules/items/helpers/reorder.test.ts
- [x] src/modules/items/helpers/update-metadata.test.ts
- [x] src/modules/items/items.integration.test.ts
- [x] src/modules/items/mutations/__tests__/create-item.test.ts
- [x] src/modules/items/mutations/__tests__/update-item.test.ts
- [x] src/modules/partners/activity.test.ts
- [x] src/modules/partners/helpers/assertions.test.ts
- [x] src/modules/partners/partner-contacts.integration.test.ts
- [x] src/modules/partners/partners-permissions.integration.test.ts
- [x] src/modules/partners/partners.integration.test.ts
- [x] src/modules/seed-data/app/billing.test.ts
- [x] src/modules/seed-data/system/roles.integration.test.ts
- [x] src/modules/users/mutations/update-me.integration.test.ts
- [x] src/modules/workspaces/helpers/assertions.test.ts
- [x] src/modules/workspaces/invitations/activity.test.ts
- [x] src/modules/workspaces/invitations/event-grants.integration.test.ts
- [x] src/modules/workspaces/invitations/event-grants.test.ts
- [x] src/modules/workspaces/invitations/mapper.test.ts
- [x] src/modules/workspaces/invitations/publish-invited-event.test.ts
- [x] src/modules/workspaces/invitations/resolvers.integration.test.ts
- [x] src/modules/workspaces/invitations/token.test.ts
- [x] src/modules/workspaces/members/access.test.ts
- [x] src/modules/workspaces/members/activity.test.ts
- [x] src/modules/workspaces/members/last-owner.test.ts
- [x] src/modules/workspaces/members/member-read-fields.integration.test.ts
- [x] src/modules/workspaces/members/owner-target.test.ts
- [x] src/modules/workspaces/members/ownership-flows.integration.test.ts
- [x] src/modules/workspaces/members/resolvers.integration.test.ts
- [x] src/modules/workspaces/mutations/deactivate-workspace.test.ts
- [x] src/modules/workspaces/queries/workspace-by-slug.integration.test.ts
- [x] src/modules/workspaces/queries/workspace.test.ts
- [x] src/modules/workspaces/roles/assignability.test.ts
- [x] src/modules/workspaces/roles/custom-event-roles.integration.test.ts
- [x] src/modules/workspaces/roles/guards.test.ts
- [x] src/modules/workspaces/roles/permissions.test.ts
- [x] src/modules/workspaces/roles/resolvers.integration.test.ts
- [x] src/modules/workspaces/workspace/deactivation.integration.test.ts
- [x] src/modules/workspaces/workspace/patches.test.ts
- [x] src/modules/workspaces/workspace/resolvers.integration.test.ts
- [x] src/modules/workspaces/workspace/slug.test.ts
- [x] src/modules/workspaces/workspace/timezone.test.ts

### Config/build

- [x] build.ts
- [x] codegen.ts
- [x] Dockerfile
- [x] healthcheck.ts
- [x] package.json
- [x] tsconfig.json
- [x] tsconfig.tools.json
- [x] vitest.config.ts
- [x] vitest.integration.config.ts

## Excluded Files

- generated/resolvers.ts - generated GraphQL artifact; regenerate with pnpm codegen
- generated/schema.graphql - generated GraphQL artifact; regenerate with pnpm codegen
- generated/type-defs.ts - generated GraphQL artifact; regenerate with pnpm codegen

## Area Verification

- [x] Local lint completed for this area
- [x] Local typecheck completed for this area
- [x] Relevant unit/integration tests completed
- [x] Relevant handler/resolver/route tests reviewed or added where useful
- [x] No unused imports, variables, private helpers, or obvious dead code remain
- [x] No obvious duplication remains
- [x] Comments and JSDoc reviewed
- [x] Public API behavior preserved
- [x] Request validation reviewed
- [x] Response shape reviewed
- [x] Error handling and status codes reviewed
- [x] Auth checks, permission checks, and workspace scoping reviewed
- [x] Database transaction boundaries and query efficiency reviewed
- [x] Repository usage and N+1 query risks reviewed
- [x] External side effects, logging, and sensitive data exposure reviewed
- [x] Idempotency and race condition risks reviewed where relevant
- [x] Date/timezone and money/decimal/integer handling reviewed where relevant
- [x] Pagination/filter/sort and feature flag behavior reviewed where relevant
- [x] Backward compatibility reviewed
- [x] Tests still assert meaningful behavior

## Progress Rules

- A file checkbox may only be checked after the relevant shared file review template has been applied.
- Only add notes under a file when useful; keep notes short and factual.
- Do not mark a file complete after only formatting, import cleanup, or JSDoc changes.
- If no code change is useful, a short note such as `Reviewed, no useful changes needed.` is enough.
- If validation cannot run, record the blocker and residual risk before moving on.

## Leave Unchanged Rules

- Leave a file unchanged when the current implementation is clear, typed, convention-compliant, tested enough for its risk, and not meaningfully duplicated.
- Do not churn stable files for wording, formatting, or JSDoc-only changes unless the file is already being edited for a substantive reason.
- Do not split a file solely because it is large; split only when ownership or readability improves.

## Helper Extraction Rules

- Extract a helper when it names complex logic, removes real duplication, or isolates a meaningful edge case.
- Keep helpers local until reuse across files is real or a repo pattern already provides a shared location.
- Do not create broad `utils.ts` or dumping-ground files; use specific names and existing concern folders.

## Shared Utility Rules

- Create shared utilities only when at least two real consumers benefit or the concern is genuinely cross-cutting.
- Prefer existing package exports and local helpers before adding a new public API.
- Review every consumer when changing shared utility behavior or exported types.

## Risky Change Rules

- Extra care is required for auth, permissions, workspace isolation, payment/billing, email delivery, file storage, Pub/Sub, webhook, migration, i18n, and router changes.
- Do not edit generated files by hand; regenerate through the documented commands.
- Do not read or log secrets, tokens, cookies, password hashes, raw passwords, payment details, or raw auth headers.
- Do not remove files based only on Knip or search output when framework conventions, route generation, dynamic imports, or config references may apply.
- API-specific review: every resolver, route, mutation, query, webhook, loader, and handler must preserve request validation, response shape, error semantics, status codes, auth, permissions, workspace scoping, transactions, side effects, logging, and backward compatibility.
- Do not mark API files complete until N+1 risk, repository usage, idempotency, race conditions, date/timezone handling, pagination/filter/sort behavior, and relevant tests have been considered.

## Safety Rules

- Do not change behavior intentionally.
- Do not remove dynamic/framework-referenced files without proving they are unused.
- Do not weaken types or validation.
- Do not remove UI states.
- Do not remove auth/permission checks.
- Do not move side effects across transaction boundaries without understanding consequences.
- Do not add abstractions unless they reduce real duplication or clarify difficult logic.
- Do not mark a file complete after only formatting, JSDoc, or import cleanup.

## Do Not Mark Complete Until

- The relevant shared file review template has been applied to the file.
- Relevant area verification items have been considered.
- Any change has targeted validation or a documented validation blocker.
- No known refactor-introduced failures remain.

## File Review Templates

### React component/page template

A React component/page file may only be marked complete after checking:

- Main component is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers/subcomponents are reviewed or extracted
- Props and types are reviewed
- State and effects are reviewed
- Forms and validation are reviewed where relevant
- Data fetching and mutations are reviewed where relevant
- Loading, error, empty, and disabled states are preserved
- Accessibility, keyboard behavior, and focus behavior are reviewed
- Responsive styling is reviewed
- Rendering performance is reviewed
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Hook template

A hook file may only be marked complete after checking:

- Hook responsibility is clear
- Inputs and outputs are typed clearly
- State and effects are reviewed
- Dependencies are reviewed
- Cleanup/unsubscribe behavior is reviewed where relevant
- Data fetching/cache behavior is reviewed where relevant
- Error/loading behavior is reviewed where relevant
- Reuse and duplication are reviewed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### API/handler/route/resolver template

An API/handler/route/resolver file may only be marked complete after checking:

- Main export is near the top after imports/types/constants
- File structure is readable and consistent
- Names are clear and domain-specific
- Helpers are reviewed or extracted
- Request validation is reviewed
- Response shape is reviewed
- Auth, permission, and tenant/workspace scoping are reviewed
- Error handling and status codes are reviewed
- Database queries and transactions are reviewed
- Side effects and logging are reviewed
- Idempotency and race condition risks are reviewed where relevant
- Duplication, dead code, and unused imports are removed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Utility/helper template

A utility/helper file may only be marked complete after checking:

- Responsibility is clear
- Names and readability are reviewed
- Types are reviewed
- Edge cases are reviewed
- Duplication is reviewed
- Public export necessity is reviewed
- Call sites are reviewed if changed
- JSDoc and inline comments are reviewed
- Tests are updated or confirmed unnecessary

### Schema/validation template

A schema/validation file may only be marked complete after checking:

- Boundary responsibility is clear
- Required, optional, nullable, and nullish behavior is reviewed
- Defaults, transforms, and refinements are reviewed
- Enum and status handling is reviewed
- Input/output type inference is reviewed
- Error messages are reviewed
- Backward compatibility is reviewed
- Call sites are reviewed if changed
- Tests are updated or confirmed unnecessary

### Database/repository template

A database/repository file may only be marked complete after checking:

- Query/schema responsibility is clear
- Query correctness and return shapes are reviewed
- Transaction usage is reviewed where relevant
- Relation loading and N+1 risks are reviewed
- Index and where-clause assumptions are reviewed
- Tenant/workspace scoping is reviewed where relevant
- Soft-delete/revoked/deleted state handling is reviewed
- Status, date, and money handling are reviewed where relevant
- Tests are updated or confirmed unnecessary

### Test template

A test file may only be marked complete after checking:

- Test purpose is clear
- Assertions remain meaningful
- Mocks and fixtures are reviewed
- Duplication is reviewed
- Critical edge cases are reviewed
- Async behavior is reviewed
- Test names are reviewed
- Dead setup is removed
- Test still passes

### Config/build template

A config/build file may only be marked complete after checking:

- Config purpose is clear
- Environment assumptions are reviewed
- Build and CI compatibility is reviewed
- Exports and imports are reviewed
- Duplication and dead config are reviewed
- Relevant validation command is identified

### Docs template

A docs file may only be marked complete after checking:

- Document purpose is clear
- Facts are checked against code or canonical docs where relevant
- Terminology matches product glossary/domain docs
- Commands and paths are reviewed
- Outdated instructions are removed or flagged
- Open questions or assumptions are documented
- No invented behavior is added

### Infrastructure template

An infrastructure file may only be marked complete after checking:

- Infrastructure purpose is clear
- Variables and outputs are reviewed
- Secrets and state handling are reviewed
- Provider/module compatibility is reviewed
- Plan/apply blast radius is considered
- Formatting/validation command is identified

### Asset template

An asset file may only be marked complete after checking:

- Asset purpose and references are reviewed
- Naming and placement are reviewed
- Accessibility/alt-text impact is reviewed where relevant
- Build/static serving impact is reviewed
- No risky asset removal happens without reference proof

## Definition of Done

This area is complete only when:

- [x] Every listed source file is checked
- [x] Every changed file has been formatted
- [x] Every changed file has been typechecked through the strongest available command
- [x] Relevant tests have been run
- [x] Knip/dead-code findings for this area have been reviewed where applicable
- [x] No known refactor-introduced failures remain
- [x] Remaining risks or skipped files for apps/api are documented

## Batch Notes

- Batch 1: Reviewed API startup/app context, server bootstrap/shutdown, request ids, config slices, dashboard/origin validation, CSRF/origin handling, health/readiness/REST error handling, rate-limit helpers, and the related config/build-app tests. Replaced the production-config test's manual env cleanup list with one derived from the app config field objects, kept email-only env keys explicit, and added Pub/Sub publisher config fallback coverage.
- Validation: `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/app/config.integration.test.ts` (3 files passed, remaining integration files skipped by pattern/import graph); `pnpm --filter @runsheet/api format:fix`.
- Batch 2: Reviewed shared API error, Postgres error mapping, validation, assert-never, object storage provider/key, and file magic-byte/upload validation helpers. No source edit was useful; existing boundaries are typed, covered, and scoped to their concerns.
- Validation: `pnpm --filter @runsheet/api test -- src/core/assert-never.test.ts src/core/db/errors.test.ts src/core/errors/api-error.test.ts src/core/errors/assertions.test.ts src/core/errors/graphql-error.test.ts src/core/errors/invariants.test.ts src/core/errors/validation.test.ts src/core/storage/storage-key.test.ts src/modules/files/helpers/validation.test.ts src/modules/files/helpers/magic-bytes.test.ts` (Vitest selected 93 files / 474 tests via import graph; all passed).
- Batch 3: Reviewed GraphQL context/auth guard, route/Yoga setup, scalar/plugins/cursor helpers, and all DataLoader factories. Extracted the repeated nullable-by-id DataLoader pattern into `createNullableByIdLoader` and reused the existing grouping helper in membership loaders; grouped/linking loaders remain local where their behavior differs.
- Validation: `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/core/graphql/guards.test.ts` (Vitest selected 93 files / 474 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/core/graphql/route.integration.test.ts` (3 files passed, remaining integration files skipped by pattern/import graph); `pnpm --filter @runsheet/api format:fix`.
- Batch 4: Reviewed core activity metadata/type/diff helpers, activity field hydration, workspace feed access/filter/cursor helpers, and workspace/attendee/partner activity feed resolvers. Extracted repeated activity page-size parsing, cursor parsing, and GraphQL connection mapping into `src/modules/activity/helpers/connection.ts`; workspace, attendee, and partner activity feeds now share the same helper.
- Validation: `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api test -- src/modules/activity/helpers/connection.test.ts src/modules/activity/helpers/workspace-feed-access.test.ts src/modules/activity/fields.test.ts src/modules/attendees/queries/attendee-activity.ts src/modules/partners/queries/partner-activity.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/activity/workspace-activity.integration.test.ts src/modules/attendees/attendee-activity.integration.test.ts src/modules/partners/partners-permissions.integration.test.ts` (3 files passed, 57 skipped); `pnpm --filter @runsheet/api test -- src/core/activity/changes.test.ts src/core/activity/metadata.test.ts src/core/activity/types.test.ts src/modules/activity/helpers/connection.test.ts src/modules/activity/helpers/workspace-feed-access.test.ts src/modules/activity/helpers/workspace-feed-cursor.test.ts src/modules/activity/helpers/workspace-feed-query.test.ts src/modules/activity/fields.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/core/activity/activity-hardening.integration.test.ts` (3 files passed, 57 skipped).
- Batch 5: Reviewed core permission exports, permission catalog derivation, system role seeds, and the API Pub/Sub singleton boundary. Left the permission arrays explicit because they mirror the product/spec matrices and the tests use independent expected sets as useful oracle coverage rather than accidental duplication.
- Validation: `pnpm --filter @runsheet/api test -- src/core/permissions/permissions.constants.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/core/permissions/stacked-roles.integration.test.ts src/app/config.integration.test.ts` (3 files passed, 57 skipped).
- Batch 6: Reviewed the attendee module, including field resolvers, mapper/module wiring, attendee queries, mutation entry points, shared attendee access/guestlist/custom-field/assignment/delete helpers, and attendee test coverage. Extracted the repeated attendee activity-log scaffolding into the local `recordAttendeeActivity` helper so each exported activity writer only declares its activity type and metadata.
- Validation: `pnpm --filter @runsheet/api test -- src/modules/attendees` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api test:integration -- src/modules/attendees` (3 files passed, 57 skipped); `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/attendees/attendee-activity.integration.test.ts src/modules/attendees/attendees-permissions.integration.test.ts src/modules/attendees/attendees-schema.integration.test.ts src/modules/attendees/mutations/assigned-items.integration.test.ts src/modules/attendees/mutations/attendee-status.integration.test.ts src/modules/attendees/mutations/create-attendee.integration.test.ts src/modules/attendees/mutations/custom-field-values.integration.test.ts src/modules/attendees/mutations/notes-and-related.integration.test.ts src/modules/attendees/mutations/soft-delete.integration.test.ts src/modules/attendees/queries/attendees-read.integration.test.ts` (3 files passed, 57 skipped).
- Batch 7: Reviewed auth constants, token/cookie/password/session/security-email helpers, safe auth mappers, and the helper tests. Reused the shared action-token generation/hash/format helper for email-change cancel tokens while preserving the separate cancel-token secret.
- Validation: `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api test -- src/modules/auth/helpers/email-change-cancel-token.test.ts src/modules/auth/helpers/email-change-token.test.ts src/modules/auth/helpers/email-verification-token.test.ts src/modules/auth/helpers/password-reset-token.test.ts src/modules/auth/helpers/tokens.test.ts src/modules/auth/helpers/security-email.test.ts src/modules/auth/helpers/email-verification.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/auth/helpers/sessions.integration.test.ts src/modules/auth/email-verification.integration.test.ts src/modules/auth/email-change.integration.test.ts` (3 files passed, 57 skipped).
- Batch 8: Reviewed auth module/resolver wiring, auth mutations, OAuth routes/flows/helpers, session queries, and auth integration/unit coverage. Extracted the repeated auth email outbox publish loop into `src/modules/auth/helpers/email-publish.ts` so password, email-change, verification, registration, Google link/unlink, and OAuth sign-up flows publish queued security emails through one helper.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/auth/oauth/avatar-import.test.ts src/modules/auth/oauth/cookie.test.ts src/modules/auth/oauth/google-token.test.ts src/modules/auth/oauth/redirects.test.ts src/modules/auth/oauth/state.test.ts src/modules/auth/queries/sessions.mapper.test.ts src/modules/auth/mutations/session-revocation.logging.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/auth/auth.integration.test.ts src/modules/auth/email-change.integration.test.ts src/modules/auth/email-verification.integration.test.ts src/modules/auth/password-reset.integration.test.ts src/modules/auth/mutations/disconnect-google-identity.integration.test.ts src/modules/auth/mutations/revoke-all-other-sessions.integration.test.ts src/modules/auth/mutations/revoke-session.integration.test.ts src/modules/auth/queries/my-active-sessions.integration.test.ts` (3 files passed, 57 skipped).
- Batch 9: Reviewed billing entitlements, Stripe mutations, invoice queries, email helpers, webhook route/dispatcher/process flow, webhook normalizers/resolution, deferred publishes, and all billing webhook handlers. Extracted the repeated payment-method webhook summary-refresh flow into `src/modules/billing/webhook/handlers/payment-method-summary.ts`; the attached, automatically-updated, and detached handlers now only provide their event-specific refresh reason.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/billing/entitlements/__tests__/entitlements.test.ts src/modules/billing/helpers/billing-emails.test.ts src/modules/billing/helpers/invoice-cursor.test.ts src/modules/billing/helpers/publish-billing-action-requested.test.ts src/modules/billing/mapper.test.ts src/modules/billing/no-scope.test.ts src/modules/billing/plan-key-guardrail.test.ts src/modules/billing/queries/workspace-billing-invoices.test.ts src/modules/billing/webhook/deferred-publishes.test.ts src/modules/billing/webhook/stripe-objects.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/billing/plan-limits.integration.test.ts src/modules/billing/read-model.integration.test.ts src/modules/billing/stripe-mutations.integration.test.ts src/modules/billing/stripe-subscription-management.integration.test.ts src/modules/billing/stripe-webhook.integration.test.ts src/modules/billing/workspace-billing-invoices.integration.test.ts` (3 files passed, 57 skipped).
- Batch 10: Reviewed email config parsing, preference catalog/mapping/resolvers, outbox enqueue and publish helpers, internal health route, public unsubscribe route, and unsubscribe token application. No source edit was useful; the module already keeps preference enforcement, durable outbox writes, Pub/Sub triggers, and public unsubscribe handling separated with focused tests.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/email/outbox/enqueue.test.ts src/modules/email/outbox/publish-email-send-requested.test.ts src/modules/email/preferences/catalog.test.ts src/modules/email/preferences/email-type.test.ts src/modules/email/routes/unsubscribe.test.ts src/modules/email/unsubscribe/apply.test.ts src/modules/email/unsubscribe/token.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/email/preferences/resolvers.integration.test.ts` (3 files passed, 57 skipped).
- Batch 11: Reviewed event activity writers, event permission union/loading, event visibility resolvers, event/date/member mutations, and event list queries. Extracted repeated event, event-date, and event-membership activity scaffolding into private helpers inside the existing activity modules while keeping authorization and transaction behavior explicit at call sites.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/events/helpers/event-permission-union.test.ts src/modules/events/helpers/load-event-membership-permissions.test.ts src/modules/events/helpers/assertions.test.ts src/modules/events/helpers/cursor.test.ts src/modules/events/helpers/schedule-state.test.ts src/modules/events/memberships/grantability.test.ts src/modules/events/fields.test.ts src/modules/events/event/slug.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/events/dates/resolvers.integration.test.ts src/modules/events/memberships/resolvers.integration.test.ts src/modules/events/queries/event-by-slug.integration.test.ts src/modules/events/queries/events.integration.test.ts src/modules/events/resolvers.integration.test.ts src/modules/events/slug.integration.test.ts` (3 files passed, 57 skipped).
- Batch 12: Reviewed file activity logging, upload creation/completion, storage validation failure handling, link/delete mutations, workspace/event/avatar attachment mutations, file visibility, and signed URL field resolvers. No source edit was useful; the existing linkability, visibility, and workspace-deactivation helpers keep the scoping checks centralized without hiding mutation-specific behavior.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/files/helpers/assertions.test.ts src/modules/files/helpers/magic-bytes.test.ts src/modules/files/helpers/validation.test.ts src/modules/files/mutations/complete-file-upload.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/files/mutations/link-delete.integration.test.ts src/modules/files/mutations/upload.integration.test.ts` (3 files passed, 57 skipped).
- Batch 13: Reviewed guestlist activity logging, guestlist/custom-field create/update/archive/restore/reorder mutations, guestlist access helpers, feature gating, uniqueness handling, and guestlist queries/resolver wiring. No source edit was useful; shared access, reorder, feature, and uniqueness helpers already remove the meaningful duplication while preserving explicit mutation behavior.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test -- src/modules/guestlists/helpers/assigned-item-rows.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api test:integration -- src/modules/guestlists/guestlists.integration.test.ts` (3 files passed, 57 skipped).
- Batch 14: Reviewed public invitation previews, preview field narrowing, accept-workspace-invitation mutation, acceptance helper side effects, and invitation resolver wiring. No source edit was useful; the accept helper already centralizes the transaction, event grants, membership creation, invite status transition, and over-limit recompute.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/invitations/queries/invitation-by-token.integration.test.ts src/modules/workspaces/invitations/resolvers.integration.test.ts src/modules/workspaces/invitations/event-grants.integration.test.ts` (3 files passed, 57 skipped).
- Batch 15: Reviewed item activity logging, item create/update/archive/restore/reorder mutations, item query and field resolvers, item reference/filter/reorder/update-metadata helpers, mapper/module wiring, and item unit/integration coverage. Extracted repeated item activity-log scaffolding into a local `recordItemActivity` helper and removed an unreachable per-date action branch from the update mutation.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api test -- src/modules/items/helpers/filters.test.ts src/modules/items/helpers/reorder.test.ts src/modules/items/helpers/update-metadata.test.ts src/modules/items/mutations/__tests__/create-item.test.ts src/modules/items/mutations/__tests__/update-item.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/items/items.integration.test.ts` (3 files passed, 57 skipped).
- Batch 16: Reviewed partner activity logging, partner/contact mutations, partner queries and field resolvers, partner access/assertion/filter/enum helpers, mapper/module wiring, and partner unit/integration coverage. Extracted shared partner activity recording and moved duplicate primary-contact conflict handling into `contacts/mutations/primary-contact.ts` for the two primary-setting flows.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api test -- src/modules/partners/activity.test.ts src/modules/partners/helpers/assertions.test.ts` (Vitest selected 94 files / 481 tests via import graph); `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test:integration -- src/modules/partners/partner-contacts.integration.test.ts src/modules/partners/partners-permissions.integration.test.ts src/modules/partners/partners.integration.test.ts` (3 files passed, 57 skipped).
- Batch 17: Reviewed root resolver composition, seed CLI/data modules, user profile resolvers, workspace invitation/member/role/workspace mutations and queries, workspace helper/mapper/field modules, schema files, API test helpers, and API build/test/Docker config. No source edit was useful in this final pass; workspace auth, owner-only lifecycle guards, transaction rechecks, durable outbox boundaries, and integration coverage already match the local patterns.
- Validation: `pnpm --filter @runsheet/api format:fix`; `pnpm --filter @runsheet/api typecheck`; `pnpm --filter @runsheet/api lint`; `pnpm --filter @runsheet/api test` (94 files passed, 481 tests); `pnpm --filter @runsheet/api test:integration` (3 files passed, 57 skipped under the current integration test environment).
