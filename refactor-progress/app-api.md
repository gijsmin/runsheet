# apps/api

Area type: api
Tracked source files: 654

## Validation Commands

- `pnpm --filter @runsheet/api lint`
- `pnpm --filter @runsheet/api typecheck`
- `pnpm --filter @runsheet/api test`
- `pnpm --filter @runsheet/api test:integration where TEST_DATABASE_URL is available`
- `pnpm codegen:check when GraphQL SDL or operation contracts change`

## Source Files

### API/handlers/routes

- [ ] src/app/app-context.ts
- [ ] src/app/config/auth.ts
- [ ] src/app/config/email.ts
- [ ] src/app/config/google-oauth.ts
- [ ] src/app/config/pubsub.ts
- [ ] src/app/config/server.ts
- [ ] src/app/security/csrf.ts
- [ ] src/core/activity/changes.ts
- [ ] src/core/activity/metadata.ts
- [ ] src/core/activity/record.ts
- [ ] src/core/activity/types.ts
- [ ] src/core/graphql/context.ts
- [ ] src/core/graphql/guards.ts
- [ ] src/core/graphql/loaders/attendees.ts
- [ ] src/core/graphql/loaders/events.ts
- [ ] src/core/graphql/loaders/files.ts
- [ ] src/core/graphql/loaders/guestlists.ts
- [ ] src/core/graphql/loaders/index.ts
- [ ] src/core/graphql/loaders/item-date-limits.ts
- [ ] src/core/graphql/loaders/item-dates.ts
- [ ] src/core/graphql/loaders/item-guestlists.ts
- [ ] src/core/graphql/loaders/items.ts
- [ ] src/core/graphql/loaders/memberships.ts
- [ ] src/core/graphql/loaders/partners.ts
- [ ] src/core/graphql/loaders/required.ts
- [ ] src/core/graphql/loaders/roles.ts
- [ ] src/core/graphql/loaders/types.ts
- [ ] src/core/graphql/loaders/users.ts
- [ ] src/core/graphql/loaders/utils.ts
- [ ] src/core/graphql/loaders/viewer-permissions.ts
- [ ] src/core/graphql/loaders/workspaces.ts
- [ ] src/core/graphql/route.ts
- [ ] src/core/graphql/server.ts
- [ ] src/core/http/health.routes.ts
- [ ] src/core/http/readiness.routes.ts
- [ ] src/core/http/routes.ts
- [ ] src/core/permissions/index.ts
- [ ] src/core/permissions/permissions.constants.ts
- [ ] src/core/permissions/roles.constants.ts
- [ ] src/lib/pubsub.ts
- [ ] src/modules/activity/fields.ts
- [ ] src/modules/activity/helpers/workspace-feed-access.ts
- [ ] src/modules/activity/helpers/workspace-feed-cursor.ts
- [ ] src/modules/activity/helpers/workspace-feed-query.ts
- [ ] src/modules/activity/mapper.ts
- [ ] src/modules/activity/module.ts
- [ ] src/modules/activity/queries/workspace-activity.ts
- [ ] src/modules/attendees/activity.ts
- [ ] src/modules/attendees/mutations/add-attendee-note.ts
- [ ] src/modules/attendees/mutations/add-related-attendee.ts
- [ ] src/modules/attendees/mutations/approve-attendee.ts
- [ ] src/modules/attendees/mutations/assign-item.ts
- [ ] src/modules/attendees/mutations/change-attendee-guestlist.ts
- [ ] src/modules/attendees/mutations/create-attendee.ts
- [ ] src/modules/attendees/mutations/decline-attendee.ts
- [ ] src/modules/attendees/mutations/delete-attendee-note.ts
- [ ] src/modules/attendees/mutations/delete-attendee.ts
- [ ] src/modules/attendees/mutations/remove-assigned-item.ts
- [ ] src/modules/attendees/mutations/remove-related-attendee.ts
- [ ] src/modules/attendees/mutations/restore-attendee.ts
- [ ] src/modules/attendees/mutations/set-attendee-custom-field-values.ts
- [ ] src/modules/attendees/mutations/update-attendee-note.ts
- [ ] src/modules/attendees/mutations/update-attendee.ts
- [ ] src/modules/attendees/queries/attendee-activity.ts
- [ ] src/modules/attendees/queries/attendee-by-display-number.ts
- [ ] src/modules/attendees/queries/attendee.ts
- [ ] src/modules/attendees/queries/attendees.ts
- [ ] src/modules/attendees/resolvers.ts
- [ ] src/modules/auth/constants.ts
- [ ] src/modules/auth/helpers/action-token.ts
- [ ] src/modules/auth/helpers/cookies.ts
- [ ] src/modules/auth/helpers/email-change-cancel-token.ts
- [ ] src/modules/auth/helpers/email-change-logging.ts
- [ ] src/modules/auth/helpers/email-change-token.ts
- [ ] src/modules/auth/helpers/email-verification-token.ts
- [ ] src/modules/auth/helpers/email-verification.ts
- [ ] src/modules/auth/helpers/email.ts
- [ ] src/modules/auth/helpers/logout.ts
- [ ] src/modules/auth/helpers/password-reset-token.ts
- [ ] src/modules/auth/helpers/password.ts
- [ ] src/modules/auth/helpers/security-email.ts
- [ ] src/modules/auth/helpers/sessions.ts
- [ ] src/modules/auth/helpers/tokens.ts
- [ ] src/modules/auth/mapper.ts
- [ ] src/modules/auth/mappers/email-change-request.ts
- [ ] src/modules/auth/module.ts
- [ ] src/modules/auth/mutations/cancel-email-change-by-token.ts
- [ ] src/modules/auth/mutations/cancel-email-change.ts
- [ ] src/modules/auth/mutations/change-password.ts
- [ ] src/modules/auth/mutations/confirm-email-change.ts
- [ ] src/modules/auth/mutations/disconnect-google-identity.ts
- [ ] src/modules/auth/mutations/login.ts
- [ ] src/modules/auth/mutations/logout.ts
- [ ] src/modules/auth/mutations/register.ts
- [ ] src/modules/auth/mutations/request-email-change.ts
- [ ] src/modules/auth/mutations/request-email-verification.ts
- [ ] src/modules/auth/mutations/request-password-reset.ts
- [ ] src/modules/auth/mutations/reset-password.ts
- [ ] src/modules/auth/mutations/revoke-all-other-sessions.ts
- [ ] src/modules/auth/mutations/revoke-session.ts
- [ ] src/modules/auth/mutations/verify-email.ts
- [ ] src/modules/auth/oauth/avatar-import.ts
- [ ] src/modules/auth/oauth/cookie.ts
- [ ] src/modules/auth/oauth/flows.ts
- [ ] src/modules/auth/oauth/google-client.ts
- [ ] src/modules/auth/oauth/google-token.ts
- [ ] src/modules/auth/oauth/redirects.ts
- [ ] src/modules/auth/oauth/request-auth.ts
- [ ] src/modules/auth/oauth/state.ts
- [ ] src/modules/auth/oauth/types.ts
- [ ] src/modules/auth/queries/my-active-sessions.ts
- [ ] src/modules/auth/queries/sessions.mapper.ts
- [ ] src/modules/auth/resolvers.ts
- [ ] src/modules/auth/routes.ts
- [ ] src/modules/auth/routes/csrf.ts
- [ ] src/modules/auth/routes/google-oauth-callback.ts
- [ ] src/modules/auth/routes/google-oauth-start.ts
- [ ] src/modules/auth/routes/logout.ts
- [ ] src/modules/auth/routes/refresh.ts
- [ ] src/modules/auth/types.ts
- [ ] src/modules/billing/activity.ts
- [ ] src/modules/billing/entitlements/can-create-active-event.ts
- [ ] src/modules/billing/entitlements/can-create-guestlist.ts
- [ ] src/modules/billing/entitlements/can-invite-workspace-user.ts
- [ ] src/modules/billing/entitlements/can-publish-event.ts
- [ ] src/modules/billing/entitlements/can-submit-order.ts
- [ ] src/modules/billing/entitlements/errors.ts
- [ ] src/modules/billing/entitlements/get-attendee-soft-limit-status.ts
- [ ] src/modules/billing/entitlements/has-feature.ts
- [ ] src/modules/billing/entitlements/index.ts
- [ ] src/modules/billing/entitlements/limit-usage.ts
- [ ] src/modules/billing/entitlements/plan-downgrade-overrun.ts
- [ ] src/modules/billing/helpers/billing-email-enqueue.ts
- [ ] src/modules/billing/helpers/billing-email-formatting.ts
- [ ] src/modules/billing/helpers/billing-email-recipient.ts
- [ ] src/modules/billing/helpers/billing-emails.ts
- [ ] src/modules/billing/helpers/coerce.ts
- [ ] src/modules/billing/helpers/dashboard-urls.ts
- [ ] src/modules/billing/helpers/enqueue-deactivation-cancel.ts
- [ ] src/modules/billing/helpers/enqueue-sync-billing-summary.ts
- [ ] src/modules/billing/helpers/get-or-create-stripe-customer.ts
- [ ] src/modules/billing/helpers/idempotency.ts
- [ ] src/modules/billing/helpers/invoice-cursor.ts
- [ ] src/modules/billing/helpers/publish-billing-action-requested.ts
- [ ] src/modules/billing/helpers/webhook-logging.ts
- [ ] src/modules/billing/helpers/webhook-stages.ts
- [ ] src/modules/billing/mapper.ts
- [ ] src/modules/billing/module.ts
- [ ] src/modules/billing/mutations/cancel-workspace-subscription.ts
- [ ] src/modules/billing/mutations/change-workspace-subscription-plan.ts
- [ ] src/modules/billing/mutations/open-workspace-billing-portal.ts
- [ ] src/modules/billing/mutations/reactivate-workspace-subscription.ts
- [ ] src/modules/billing/mutations/start-workspace-checkout.ts
- [ ] src/modules/billing/queries/plan-catalog.ts
- [ ] src/modules/billing/queries/plan-downgrade-overrun.ts
- [ ] src/modules/billing/queries/workspace-billing-invoices.ts
- [ ] src/modules/billing/queries/workspace-billing-usage.ts
- [ ] src/modules/billing/queries/workspace-billing.ts
- [ ] src/modules/billing/resolvers.ts
- [ ] src/modules/billing/routes.ts
- [ ] src/modules/billing/routes/webhook.ts
- [ ] src/modules/billing/scripts/backfill-billing-summary.ts
- [ ] src/modules/billing/usage.ts
- [ ] src/modules/billing/webhook/billing-normalizers.ts
- [ ] src/modules/billing/webhook/billing-resolution.ts
- [ ] src/modules/billing/webhook/context.ts
- [ ] src/modules/billing/webhook/deferred-publishes.ts
- [ ] src/modules/billing/webhook/dispatch.ts
- [ ] src/modules/billing/webhook/handlers/charge-succeeded.ts
- [ ] src/modules/billing/webhook/handlers/checkout-session-completed.ts
- [ ] src/modules/billing/webhook/handlers/customer-subscription-created.ts
- [ ] src/modules/billing/webhook/handlers/customer-subscription-deleted.ts
- [ ] src/modules/billing/webhook/handlers/customer-subscription-updated.ts
- [ ] src/modules/billing/webhook/handlers/customer-updated.ts
- [ ] src/modules/billing/webhook/handlers/invoice-paid.ts
- [ ] src/modules/billing/webhook/handlers/invoice-payment-failed.ts
- [ ] src/modules/billing/webhook/handlers/invoice-payment-succeeded.ts
- [ ] src/modules/billing/webhook/handlers/invoice-updated.ts
- [ ] src/modules/billing/webhook/handlers/payment-method-attached.ts
- [ ] src/modules/billing/webhook/handlers/payment-method-automatically-updated.ts
- [ ] src/modules/billing/webhook/handlers/payment-method-detached.ts
- [ ] src/modules/billing/webhook/process.ts
- [ ] src/modules/billing/webhook/stripe-objects.ts
- [ ] src/modules/email/config.ts
- [ ] src/modules/email/module.ts
- [ ] src/modules/email/mutations/update-email-preferences.ts
- [ ] src/modules/email/outbox/enqueue.ts
- [ ] src/modules/email/outbox/outbox.types.ts
- [ ] src/modules/email/outbox/publish-email-send-requested.ts
- [ ] src/modules/email/preferences/catalog.ts
- [ ] src/modules/email/preferences/email-type.ts
- [ ] src/modules/email/preferences/mapper.ts
- [ ] src/modules/email/queries/my-email-preferences.ts
- [ ] src/modules/email/resolvers.ts
- [ ] src/modules/email/routes.ts
- [ ] src/modules/email/routes/internal-email-routes.ts
- [ ] src/modules/email/routes/unsubscribe.ts
- [ ] src/modules/email/unsubscribe/apply.ts
- [ ] src/modules/email/unsubscribe/token.ts
- [ ] src/modules/events/activity.ts
- [ ] src/modules/events/dates/activity.ts
- [ ] src/modules/events/event/viewer-permissions.ts
- [ ] src/modules/events/helpers/event-permission-union.ts
- [ ] src/modules/events/helpers/load-event-membership-permissions.ts
- [ ] src/modules/events/helpers/permissions.ts
- [ ] src/modules/events/memberships/activity.ts
- [ ] src/modules/events/mutations/activate-event.ts
- [ ] src/modules/events/mutations/archive-event.ts
- [ ] src/modules/events/mutations/create-event-date.ts
- [ ] src/modules/events/mutations/create-event.ts
- [ ] src/modules/events/mutations/delete-event.ts
- [ ] src/modules/events/mutations/grant-event-membership.ts
- [ ] src/modules/events/mutations/remove-event-date.ts
- [ ] src/modules/events/mutations/restore-event.ts
- [ ] src/modules/events/mutations/revoke-event-membership.ts
- [ ] src/modules/events/mutations/update-event-date.ts
- [ ] src/modules/events/mutations/update-event.ts
- [ ] src/modules/events/queries/event-by-slug.ts
- [ ] src/modules/events/queries/event-dates.ts
- [ ] src/modules/events/queries/event-member-options.ts
- [ ] src/modules/events/queries/event-memberships.ts
- [ ] src/modules/events/queries/event-role-options.ts
- [ ] src/modules/events/queries/event.ts
- [ ] src/modules/events/queries/events.ts
- [ ] src/modules/events/resolvers.ts
- [ ] src/modules/files/activity.ts
- [ ] src/modules/files/mutations/complete-file-upload.ts
- [ ] src/modules/files/mutations/create-file-upload.ts
- [ ] src/modules/files/mutations/delete-file.ts
- [ ] src/modules/files/mutations/set-event-image.ts
- [ ] src/modules/files/mutations/set-user-avatar.ts
- [ ] src/modules/files/mutations/set-workspace-logo.ts
- [ ] src/modules/files/queries/file.ts
- [ ] src/modules/files/resolvers.ts
- [ ] src/modules/guestlists/activity.ts
- [ ] src/modules/guestlists/mutations/archive-custom-field.ts
- [ ] src/modules/guestlists/mutations/archive-guestlist.ts
- [ ] src/modules/guestlists/mutations/create-custom-field.ts
- [ ] src/modules/guestlists/mutations/create-guestlist.ts
- [ ] src/modules/guestlists/mutations/reorder-custom-fields.ts
- [ ] src/modules/guestlists/mutations/reorder-guestlists.ts
- [ ] src/modules/guestlists/mutations/restore-custom-field.ts
- [ ] src/modules/guestlists/mutations/restore-guestlist.ts
- [ ] src/modules/guestlists/mutations/update-custom-field.ts
- [ ] src/modules/guestlists/mutations/update-guestlist.ts
- [ ] src/modules/guestlists/queries/guestlist.ts
- [ ] src/modules/guestlists/queries/guestlists.ts
- [ ] src/modules/guestlists/resolvers.ts
- [ ] src/modules/invitations/mutations/accept-workspace-invitation.ts
- [ ] src/modules/invitations/queries/invitation-by-token.ts
- [ ] src/modules/invitations/resolvers.ts
- [ ] src/modules/items/activity.ts
- [ ] src/modules/items/mutations/archive-item.ts
- [ ] src/modules/items/mutations/create-item.ts
- [ ] src/modules/items/mutations/reorder-items.ts
- [ ] src/modules/items/mutations/restore-item.ts
- [ ] src/modules/items/mutations/update-item.ts
- [ ] src/modules/items/queries/item.ts
- [ ] src/modules/items/resolvers.ts
- [ ] src/modules/partners/activity.ts
- [ ] src/modules/partners/contacts/mutations/archive-partner-contact.ts
- [ ] src/modules/partners/contacts/mutations/create-partner-contact.ts
- [ ] src/modules/partners/contacts/mutations/restore-partner-contact.ts
- [ ] src/modules/partners/contacts/mutations/set-primary-partner-contact.ts
- [ ] src/modules/partners/contacts/mutations/update-partner-contact.ts
- [ ] src/modules/partners/mutations/archive-partner.ts
- [ ] src/modules/partners/mutations/create-partner.ts
- [ ] src/modules/partners/mutations/restore-partner.ts
- [ ] src/modules/partners/mutations/update-partner.ts
- [ ] src/modules/partners/queries/partner-activity.ts
- [ ] src/modules/partners/queries/partner.ts
- [ ] src/modules/partners/queries/partners.ts
- [ ] src/modules/partners/resolvers.ts
- [ ] src/modules/resolvers.ts
- [ ] src/modules/seed-data/app/billing.ts
- [ ] src/modules/users/mutations/update-me.ts
- [ ] src/modules/users/queries/me.ts
- [ ] src/modules/users/resolvers.ts
- [ ] src/modules/workspaces/invitations/activity.ts
- [ ] src/modules/workspaces/members/activity.ts
- [ ] src/modules/workspaces/mutations/create-role.ts
- [ ] src/modules/workspaces/mutations/create-workspace.ts
- [ ] src/modules/workspaces/mutations/deactivate-workspace.ts
- [ ] src/modules/workspaces/mutations/delete-role.ts
- [ ] src/modules/workspaces/mutations/invite-workspace-member.ts
- [ ] src/modules/workspaces/mutations/leave-workspace.ts
- [ ] src/modules/workspaces/mutations/remove-workspace-member.ts
- [ ] src/modules/workspaces/mutations/restore-role.ts
- [ ] src/modules/workspaces/mutations/restore-workspace.ts
- [ ] src/modules/workspaces/mutations/revoke-workspace-invitation.ts
- [ ] src/modules/workspaces/mutations/transfer-workspace-ownership.ts
- [ ] src/modules/workspaces/mutations/update-role-permissions.ts
- [ ] src/modules/workspaces/mutations/update-role.ts
- [ ] src/modules/workspaces/mutations/update-workspace-member-role.ts
- [ ] src/modules/workspaces/mutations/update-workspace.ts
- [ ] src/modules/workspaces/queries/my-workspaces.ts
- [ ] src/modules/workspaces/queries/permission-catalog.ts
- [ ] src/modules/workspaces/queries/restorable-workspace.ts
- [ ] src/modules/workspaces/queries/role.ts
- [ ] src/modules/workspaces/queries/roles.ts
- [ ] src/modules/workspaces/queries/workspace-by-slug.ts
- [ ] src/modules/workspaces/queries/workspace-invitations.ts
- [ ] src/modules/workspaces/queries/workspace-member.ts
- [ ] src/modules/workspaces/queries/workspace-members.ts
- [ ] src/modules/workspaces/queries/workspace.ts
- [ ] src/modules/workspaces/resolvers.ts
- [ ] src/modules/workspaces/roles/activity.ts
- [ ] src/modules/workspaces/roles/guards.ts
- [ ] src/modules/workspaces/roles/permissions.ts
- [ ] src/modules/workspaces/workspace/activity.ts
- [ ] src/modules/workspaces/workspace/viewer-permissions.ts
- [ ] src/server.ts
- [ ] test/helpers/activity.ts
- [ ] test/helpers/billing.ts

### Utilities

- [ ] run.ts
- [ ] seed.ts
- [ ] src/app/build-app.ts
- [ ] src/app/config/dashboard.ts
- [ ] src/app/config/database.ts
- [ ] src/app/config/index.ts
- [ ] src/app/config/observability.ts
- [ ] src/app/config/storage.ts
- [ ] src/app/config/stripe.ts
- [ ] src/app/config/url.ts
- [ ] src/app/request-id.ts
- [ ] src/app/shutdown.ts
- [ ] src/core/assert-never.ts
- [ ] src/core/db/errors.ts
- [ ] src/core/errors/api-error.ts
- [ ] src/core/errors/assertions.ts
- [ ] src/core/errors/graphql-error.ts
- [ ] src/core/errors/http-status.ts
- [ ] src/core/errors/invariants.ts
- [ ] src/core/graphql/cursor.ts
- [ ] src/core/graphql/plugins/depth-limit.ts
- [ ] src/core/graphql/plugins/operation-logger.ts
- [ ] src/core/graphql/scalars.ts
- [ ] src/core/http/rate-limit.ts
- [ ] src/core/storage/constants.ts
- [ ] src/core/storage/s3.provider.ts
- [ ] src/core/storage/storage-key.ts
- [ ] src/core/storage/storage.provider.ts
- [ ] src/core/storage/storage.types.ts
- [ ] src/modules/attendees/fields.ts
- [ ] src/modules/attendees/helpers/access.ts
- [ ] src/modules/attendees/helpers/assign-eligibility.ts
- [ ] src/modules/attendees/helpers/assigned-item-rows.ts
- [ ] src/modules/attendees/helpers/custom-field-values.ts
- [ ] src/modules/attendees/helpers/delete-eligibility.ts
- [ ] src/modules/attendees/helpers/graphql-enums.ts
- [ ] src/modules/attendees/helpers/guestlist.ts
- [ ] src/modules/attendees/helpers/move-guestlist.ts
- [ ] src/modules/attendees/helpers/references.ts
- [ ] src/modules/attendees/helpers/set-values.ts
- [ ] src/modules/attendees/mapper.ts
- [ ] src/modules/attendees/module.ts
- [ ] src/modules/events/dates/mapper.ts
- [ ] src/modules/events/event/slug.ts
- [ ] src/modules/events/fields.ts
- [ ] src/modules/events/helpers/assertions.ts
- [ ] src/modules/events/helpers/cursor.ts
- [ ] src/modules/events/helpers/graphql-enums.ts
- [ ] src/modules/events/helpers/patches.ts
- [ ] src/modules/events/helpers/schedule-state.ts
- [ ] src/modules/events/helpers/timezone.ts
- [ ] src/modules/events/mapper.ts
- [ ] src/modules/events/memberships/fields.ts
- [ ] src/modules/events/memberships/grantability.ts
- [ ] src/modules/events/memberships/mapper.ts
- [ ] src/modules/events/module.ts
- [ ] src/modules/files/helpers/assertions.ts
- [ ] src/modules/files/helpers/linking.ts
- [ ] src/modules/files/helpers/magic-bytes.ts
- [ ] src/modules/files/helpers/storage.ts
- [ ] src/modules/files/helpers/visibility.ts
- [ ] src/modules/files/helpers/workspace-status.ts
- [ ] src/modules/files/mapper.ts
- [ ] src/modules/files/module.ts
- [ ] src/modules/guestlists/custom-fields/fields.ts
- [ ] src/modules/guestlists/custom-fields/helpers/default-value.ts
- [ ] src/modules/guestlists/custom-fields/mapper.ts
- [ ] src/modules/guestlists/fields.ts
- [ ] src/modules/guestlists/helpers/access.ts
- [ ] src/modules/guestlists/helpers/filters.ts
- [ ] src/modules/guestlists/helpers/graphql-enums.ts
- [ ] src/modules/guestlists/helpers/reorder.ts
- [ ] src/modules/guestlists/helpers/uniqueness.ts
- [ ] src/modules/guestlists/mapper.ts
- [ ] src/modules/guestlists/module.ts
- [ ] src/modules/invitations/fields.ts
- [ ] src/modules/invitations/helpers/accept-workspace-invitation.ts
- [ ] src/modules/invitations/mapper.ts
- [ ] src/modules/invitations/module.ts
- [ ] src/modules/items/fields.ts
- [ ] src/modules/items/helpers/access.ts
- [ ] src/modules/items/helpers/filters.ts
- [ ] src/modules/items/helpers/graphql-enums.ts
- [ ] src/modules/items/helpers/id-diff.ts
- [ ] src/modules/items/helpers/references.ts
- [ ] src/modules/items/helpers/reorder.ts
- [ ] src/modules/items/helpers/uniqueness.ts
- [ ] src/modules/items/helpers/update-metadata.ts
- [ ] src/modules/items/mapper.ts
- [ ] src/modules/items/module.ts
- [ ] src/modules/partners/contacts/mapper.ts
- [ ] src/modules/partners/fields.ts
- [ ] src/modules/partners/helpers/access.ts
- [ ] src/modules/partners/helpers/assertions.ts
- [ ] src/modules/partners/helpers/filters.ts
- [ ] src/modules/partners/helpers/graphql-enums.ts
- [ ] src/modules/partners/mapper.ts
- [ ] src/modules/partners/module.ts
- [ ] src/modules/seed-data/app/assigned-items.ts
- [ ] src/modules/seed-data/app/attendees.ts
- [ ] src/modules/seed-data/app/constants.ts
- [ ] src/modules/seed-data/app/dates.ts
- [ ] src/modules/seed-data/app/event-memberships.ts
- [ ] src/modules/seed-data/app/events.ts
- [ ] src/modules/seed-data/app/guestlists.ts
- [ ] src/modules/seed-data/app/invitations.ts
- [ ] src/modules/seed-data/app/items.ts
- [ ] src/modules/seed-data/app/roles.ts
- [ ] src/modules/seed-data/app/users.ts
- [ ] src/modules/seed-data/app/workspace.ts
- [ ] src/modules/seed-data/data.ts
- [ ] src/modules/seed-data/system/index.ts
- [ ] src/modules/seed-data/system/roles.ts
- [ ] src/modules/users/fields.ts
- [ ] src/modules/users/mapper.ts
- [ ] src/modules/users/module.ts
- [ ] src/modules/workspaces/helpers/assertions.ts
- [ ] src/modules/workspaces/helpers/graphql-enums.ts
- [ ] src/modules/workspaces/helpers/reserved-slugs.ts
- [ ] src/modules/workspaces/invitations/constants.ts
- [ ] src/modules/workspaces/invitations/event-grants.ts
- [ ] src/modules/workspaces/invitations/fields.ts
- [ ] src/modules/workspaces/invitations/mapper.ts
- [ ] src/modules/workspaces/invitations/publish-invited-event.ts
- [ ] src/modules/workspaces/invitations/token.ts
- [ ] src/modules/workspaces/members/access.ts
- [ ] src/modules/workspaces/members/constants.ts
- [ ] src/modules/workspaces/members/fields.ts
- [ ] src/modules/workspaces/members/labels.ts
- [ ] src/modules/workspaces/members/last-owner.ts
- [ ] src/modules/workspaces/members/mapper.ts
- [ ] src/modules/workspaces/members/owner-target.ts
- [ ] src/modules/workspaces/memberships/fields.ts
- [ ] src/modules/workspaces/memberships/mapper.ts
- [ ] src/modules/workspaces/module.ts
- [ ] src/modules/workspaces/roles/assignability.ts
- [ ] src/modules/workspaces/roles/fields.ts
- [ ] src/modules/workspaces/roles/mapper.ts
- [ ] src/modules/workspaces/roles/names.ts
- [ ] src/modules/workspaces/roles/patches.ts
- [ ] src/modules/workspaces/workspace/fields.ts
- [ ] src/modules/workspaces/workspace/mapper.ts
- [ ] src/modules/workspaces/workspace/patches.ts
- [ ] src/modules/workspaces/workspace/slug.ts
- [ ] src/modules/workspaces/workspace/timezone.ts
- [ ] src/modules/workspaces/workspace/viewer-role.ts
- [ ] src/types/graphql-depth-limit.d.ts
- [ ] test/constants.ts
- [ ] test/factories.ts
- [ ] test/global-setup.ts
- [ ] test/helpers/app.ts
- [ ] test/helpers/attendee-seed.ts
- [ ] test/helpers/db.ts
- [ ] test/helpers/events.ts
- [ ] test/helpers/graphql.ts
- [ ] test/helpers/partner-seed.ts
- [ ] test/helpers/storage.ts
- [ ] test/helpers/worker-db.ts
- [ ] test/helpers/workspaces.ts
- [ ] test/setup.ts

### Schemas/validation

- [ ] schema/activity.schema.graphql
- [ ] schema/attendee.schema.graphql
- [ ] schema/auth.schema.graphql
- [ ] schema/billing.schema.graphql
- [ ] schema/email.schema.graphql
- [ ] schema/event.schema.graphql
- [ ] schema/file.schema.graphql
- [ ] schema/guestlist.schema.graphql
- [ ] schema/invitation.schema.graphql
- [ ] schema/item.schema.graphql
- [ ] schema/partner.schema.graphql
- [ ] schema/root.schema.graphql
- [ ] schema/scalars.schema.graphql
- [ ] schema/user.schema.graphql
- [ ] schema/workspace.schema.graphql
- [ ] src/core/errors/validation.ts
- [ ] src/core/http/schemas.ts
- [ ] src/modules/files/helpers/validation.ts

### Tests

- [ ] src/app/build-app.integration.test.ts
- [ ] src/app/concurrency-hardening.integration.test.ts
- [ ] src/app/config.integration.test.ts
- [ ] src/app/rate-limit.test.ts
- [ ] src/app/security/csrf.test.ts
- [ ] src/core/activity/activity-hardening.integration.test.ts
- [ ] src/core/activity/changes.test.ts
- [ ] src/core/activity/metadata.test.ts
- [ ] src/core/activity/types.test.ts
- [ ] src/core/assert-never.test.ts
- [ ] src/core/db/errors.test.ts
- [ ] src/core/errors/api-error.test.ts
- [ ] src/core/errors/assertions.test.ts
- [ ] src/core/errors/graphql-error.test.ts
- [ ] src/core/errors/invariants.test.ts
- [ ] src/core/errors/validation.test.ts
- [ ] src/core/graphql/guards.test.ts
- [ ] src/core/graphql/route.integration.test.ts
- [ ] src/core/http/routes.integration.test.ts
- [ ] src/core/id-validation.test.ts
- [ ] src/core/logging-redaction.test.ts
- [ ] src/core/permissions/permissions.constants.test.ts
- [ ] src/core/permissions/stacked-roles.integration.test.ts
- [ ] src/core/storage/storage-key.test.ts
- [ ] src/modules/activity/fields.test.ts
- [ ] src/modules/activity/helpers/workspace-feed-access.test.ts
- [ ] src/modules/activity/helpers/workspace-feed-cursor.test.ts
- [ ] src/modules/activity/helpers/workspace-feed-query.test.ts
- [ ] src/modules/activity/workspace-activity.integration.test.ts
- [ ] src/modules/attendees/attendee-activity.integration.test.ts
- [ ] src/modules/attendees/attendees-permissions.integration.test.ts
- [ ] src/modules/attendees/attendees-schema.integration.test.ts
- [ ] src/modules/attendees/helpers/assigned-item-rows.test.ts
- [ ] src/modules/attendees/helpers/delete-eligibility.test.ts
- [ ] src/modules/attendees/helpers/graphql-enums.test.ts
- [ ] src/modules/attendees/mutations/assigned-items.integration.test.ts
- [ ] src/modules/attendees/mutations/attendee-status.integration.test.ts
- [ ] src/modules/attendees/mutations/create-attendee.integration.test.ts
- [ ] src/modules/attendees/mutations/custom-field-values.integration.test.ts
- [ ] src/modules/attendees/mutations/notes-and-related.integration.test.ts
- [ ] src/modules/attendees/mutations/soft-delete.integration.test.ts
- [ ] src/modules/attendees/queries/attendees-read.integration.test.ts
- [ ] src/modules/auth/auth.integration.test.ts
- [ ] src/modules/auth/email-change.integration.test.ts
- [ ] src/modules/auth/email-verification.integration.test.ts
- [ ] src/modules/auth/helpers/email-change-cancel-token.test.ts
- [ ] src/modules/auth/helpers/email-change-token.test.ts
- [ ] src/modules/auth/helpers/email-verification-token.test.ts
- [ ] src/modules/auth/helpers/email-verification.test.ts
- [ ] src/modules/auth/helpers/password-reset-token.test.ts
- [ ] src/modules/auth/helpers/security-email.test.ts
- [ ] src/modules/auth/helpers/sessions.integration.test.ts
- [ ] src/modules/auth/helpers/tokens.test.ts
- [ ] src/modules/auth/mutations/disconnect-google-identity.integration.test.ts
- [ ] src/modules/auth/mutations/revoke-all-other-sessions.integration.test.ts
- [ ] src/modules/auth/mutations/revoke-session.integration.test.ts
- [ ] src/modules/auth/mutations/session-revocation.logging.test.ts
- [ ] src/modules/auth/oauth/avatar-import.test.ts
- [ ] src/modules/auth/oauth/cookie.test.ts
- [ ] src/modules/auth/oauth/google-token.test.ts
- [ ] src/modules/auth/oauth/redirects.test.ts
- [ ] src/modules/auth/oauth/state.test.ts
- [ ] src/modules/auth/password-reset.integration.test.ts
- [ ] src/modules/auth/queries/my-active-sessions.integration.test.ts
- [ ] src/modules/auth/queries/sessions.mapper.test.ts
- [ ] src/modules/billing/entitlements/__tests__/entitlements.test.ts
- [ ] src/modules/billing/helpers/billing-emails.test.ts
- [ ] src/modules/billing/helpers/invoice-cursor.test.ts
- [ ] src/modules/billing/helpers/publish-billing-action-requested.test.ts
- [ ] src/modules/billing/mapper.test.ts
- [ ] src/modules/billing/no-scope.test.ts
- [ ] src/modules/billing/plan-key-guardrail.test.ts
- [ ] src/modules/billing/plan-limits.integration.test.ts
- [ ] src/modules/billing/queries/workspace-billing-invoices.test.ts
- [ ] src/modules/billing/read-model.integration.test.ts
- [ ] src/modules/billing/stripe-mutations.integration.test.ts
- [ ] src/modules/billing/stripe-subscription-management.integration.test.ts
- [ ] src/modules/billing/stripe-webhook.integration.test.ts
- [ ] src/modules/billing/webhook/deferred-publishes.test.ts
- [ ] src/modules/billing/webhook/stripe-objects.test.ts
- [ ] src/modules/billing/workspace-billing-invoices.integration.test.ts
- [ ] src/modules/email/outbox/enqueue.test.ts
- [ ] src/modules/email/outbox/publish-email-send-requested.test.ts
- [ ] src/modules/email/preferences/catalog.test.ts
- [ ] src/modules/email/preferences/email-type.test.ts
- [ ] src/modules/email/preferences/resolvers.integration.test.ts
- [ ] src/modules/email/routes/unsubscribe.test.ts
- [ ] src/modules/email/unsubscribe/apply.test.ts
- [ ] src/modules/email/unsubscribe/token.test.ts
- [ ] src/modules/events/dates/resolvers.integration.test.ts
- [ ] src/modules/events/event/slug.test.ts
- [ ] src/modules/events/fields.test.ts
- [ ] src/modules/events/helpers/assertions.test.ts
- [ ] src/modules/events/helpers/cursor.test.ts
- [ ] src/modules/events/helpers/event-permission-union.test.ts
- [ ] src/modules/events/helpers/load-event-membership-permissions.test.ts
- [ ] src/modules/events/helpers/schedule-state.test.ts
- [ ] src/modules/events/memberships/grantability.test.ts
- [ ] src/modules/events/memberships/resolvers.integration.test.ts
- [ ] src/modules/events/queries/event-by-slug.integration.test.ts
- [ ] src/modules/events/queries/events.integration.test.ts
- [ ] src/modules/events/resolvers.integration.test.ts
- [ ] src/modules/events/slug.integration.test.ts
- [ ] src/modules/files/helpers/assertions.test.ts
- [ ] src/modules/files/helpers/magic-bytes.test.ts
- [ ] src/modules/files/helpers/validation.test.ts
- [ ] src/modules/files/mutations/complete-file-upload.test.ts
- [ ] src/modules/files/mutations/link-delete.integration.test.ts
- [ ] src/modules/files/mutations/upload.integration.test.ts
- [ ] src/modules/guestlists/guestlists.integration.test.ts
- [ ] src/modules/invitations/queries/invitation-by-token.integration.test.ts
- [ ] src/modules/items/helpers/filters.test.ts
- [ ] src/modules/items/helpers/reorder.test.ts
- [ ] src/modules/items/helpers/update-metadata.test.ts
- [ ] src/modules/items/items.integration.test.ts
- [ ] src/modules/items/mutations/__tests__/create-item.test.ts
- [ ] src/modules/items/mutations/__tests__/update-item.test.ts
- [ ] src/modules/partners/activity.test.ts
- [ ] src/modules/partners/helpers/assertions.test.ts
- [ ] src/modules/partners/partner-contacts.integration.test.ts
- [ ] src/modules/partners/partners-permissions.integration.test.ts
- [ ] src/modules/partners/partners.integration.test.ts
- [ ] src/modules/seed-data/app/billing.test.ts
- [ ] src/modules/seed-data/system/roles.integration.test.ts
- [ ] src/modules/users/mutations/update-me.integration.test.ts
- [ ] src/modules/workspaces/helpers/assertions.test.ts
- [ ] src/modules/workspaces/invitations/activity.test.ts
- [ ] src/modules/workspaces/invitations/event-grants.integration.test.ts
- [ ] src/modules/workspaces/invitations/event-grants.test.ts
- [ ] src/modules/workspaces/invitations/mapper.test.ts
- [ ] src/modules/workspaces/invitations/publish-invited-event.test.ts
- [ ] src/modules/workspaces/invitations/resolvers.integration.test.ts
- [ ] src/modules/workspaces/invitations/token.test.ts
- [ ] src/modules/workspaces/members/access.test.ts
- [ ] src/modules/workspaces/members/activity.test.ts
- [ ] src/modules/workspaces/members/last-owner.test.ts
- [ ] src/modules/workspaces/members/member-read-fields.integration.test.ts
- [ ] src/modules/workspaces/members/owner-target.test.ts
- [ ] src/modules/workspaces/members/ownership-flows.integration.test.ts
- [ ] src/modules/workspaces/members/resolvers.integration.test.ts
- [ ] src/modules/workspaces/mutations/deactivate-workspace.test.ts
- [ ] src/modules/workspaces/queries/workspace-by-slug.integration.test.ts
- [ ] src/modules/workspaces/queries/workspace.test.ts
- [ ] src/modules/workspaces/roles/assignability.test.ts
- [ ] src/modules/workspaces/roles/custom-event-roles.integration.test.ts
- [ ] src/modules/workspaces/roles/guards.test.ts
- [ ] src/modules/workspaces/roles/permissions.test.ts
- [ ] src/modules/workspaces/roles/resolvers.integration.test.ts
- [ ] src/modules/workspaces/workspace/deactivation.integration.test.ts
- [ ] src/modules/workspaces/workspace/patches.test.ts
- [ ] src/modules/workspaces/workspace/resolvers.integration.test.ts
- [ ] src/modules/workspaces/workspace/slug.test.ts
- [ ] src/modules/workspaces/workspace/timezone.test.ts

### Config/build

- [ ] build.ts
- [ ] codegen.ts
- [ ] Dockerfile
- [ ] healthcheck.ts
- [ ] package.json
- [ ] tsconfig.json
- [ ] tsconfig.tools.json
- [ ] vitest.config.ts
- [ ] vitest.integration.config.ts

## Excluded Files

- generated/resolvers.ts - generated GraphQL artifact; regenerate with pnpm codegen
- generated/schema.graphql - generated GraphQL artifact; regenerate with pnpm codegen
- generated/type-defs.ts - generated GraphQL artifact; regenerate with pnpm codegen

## Area Verification

- [ ] Local lint completed for this area
- [ ] Local typecheck completed for this area
- [ ] Relevant unit/integration tests completed
- [ ] Relevant handler/resolver/route tests reviewed or added where useful
- [ ] No unused imports, variables, private helpers, or obvious dead code remain
- [ ] No obvious duplication remains
- [ ] Comments and JSDoc reviewed
- [ ] Public API behavior preserved
- [ ] Request validation reviewed
- [ ] Response shape reviewed
- [ ] Error handling and status codes reviewed
- [ ] Auth checks, permission checks, and workspace scoping reviewed
- [ ] Database transaction boundaries and query efficiency reviewed
- [ ] Repository usage and N+1 query risks reviewed
- [ ] External side effects, logging, and sensitive data exposure reviewed
- [ ] Idempotency and race condition risks reviewed where relevant
- [ ] Date/timezone and money/decimal/integer handling reviewed where relevant
- [ ] Pagination/filter/sort and feature flag behavior reviewed where relevant
- [ ] Backward compatibility reviewed
- [ ] Tests still assert meaningful behavior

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

- [ ] Every listed source file is checked
- [ ] Every changed file has been formatted
- [ ] Every changed file has been typechecked through the strongest available command
- [ ] Relevant tests have been run
- [ ] Knip/dead-code findings for this area have been reviewed where applicable
- [ ] No known refactor-introduced failures remain
- [ ] Remaining risks or skipped files for apps/api are documented
