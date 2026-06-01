# docs

Area type: docs
Tracked source files: 797

## Validation Commands

- `pnpm ai:check when agent docs/config expectations change`
- `pnpm verify:fast if docs changes imply code examples or commands should still match`

## Source Files

### Utilities

- [x] designs/items/list-empty
- [x] designs/roles-permissions/roles-permissions.list
- [x] designs/templates/auth-mvp.jsx

### Config/build

- [x] designs/coming-soon/index.html

### Docs

- [x] ai/AGENTS.md
- [x] ai/agents/full-spec-implementation-flow.md
- [x] ai/agents/implementation-flow.md
- [x] ai/agents/parallel-coordination.md
- [x] ai/agents/README.md
- [x] ai/agents/review-flow.md
- [x] ai/agents/shared-agent-playbook.md
- [x] ai/agents/spec-generation-flow.md
- [x] ai/agents/task-generation-flow.md
- [x] ai/CONVENTIONS.md
- [x] ai/ENTRYPOINTS.md
- [x] ai/SPEC_TEMPLATE.md
- [x] architecture/domains.md
- [x] architecture/frontend-apps.md
- [x] architecture/hosting.md
- [x] architecture/seo-marketing.md
- [x] designs/billing/README.md
- [x] designs/design-system.md
- [x] designs/guestlists/implementation-notes.md
- [x] designs/items/implementation-notes.md
- [x] designs/items/validation-map.md
- [x] designs/workspace.md
- [x] dev/api-architecture.md
- [x] dev/async-jobs-and-events.md
- [x] dev/auth.md
- [x] dev/dashboard-frontend-refactor-opportunities.md
- [x] dev/files.md
- [x] dev/frontend-ui-migration-plan.md
- [x] dev/operating-manual.md
- [x] dev/seeding.md
- [x] dev/storybook-hardening-plan.md
- [x] dev/ui-extraction-opportunities.md
- [x] domains/activity.md
- [x] domains/attendees.md
- [x] domains/briefing-pages.md
- [x] domains/check-in.md
- [x] domains/custom-fields.md
- [x] domains/events.md
- [x] domains/files.md
- [x] domains/guestlists.md
- [x] domains/items.md
- [x] domains/orders.md
- [x] domains/partners.md
- [x] domains/reports.md
- [x] domains/templates.md
- [x] domains/users-roles-and-permissions.md
- [x] domains/workspaces.md
- [x] i18n.md
- [x] product/core-flows.md
- [x] product/glossary.md
- [x] product/mvp.md
- [x] product/vision.md
- [x] pubsub-migration.md
- [x] README.md
- [x] specs/0001-core-foundation.md
- [x] specs/0002-dashboard-shell-and-workspace-navigation.md
- [x] specs/0004-files-and-media.md
- [x] specs/0005-workspace-settings.md
- [x] specs/0006-workspace-members-and-invitations.md
- [x] specs/0007-workspace-roles-and-permissions.md
- [x] specs/0008-workspace-invitation-event-grants.md
- [x] specs/0009-user-account-and-profile.md
- [x] specs/0010-transactional-email-infrastructure.md
- [x] specs/0011-password-reset-and-password-change.md
- [x] specs/0012-session-management.md
- [x] specs/0013-workspace-activity-feed.md
- [x] specs/0014-member-self-leave-and-ownership-transfer.md
- [x] specs/0015-workspace-deactivation-and-deletion.md
- [x] specs/0016-workspace-default-preferences.md
- [x] specs/0017-email-verification.md
- [x] specs/0018-google-oauth-social-sign-in.md
- [x] specs/0019-transactional-email-preferences.md
- [x] specs/0020-billing-and-subscription-mvp.md
- [x] specs/0021-csrf-hardening.md
- [x] specs/0022-plan-limits-and-enforcement.md
- [x] specs/0023-account-email-change.md
- [x] specs/0024-event-dashboard-shell-and-routing.md
- [x] specs/0025-event-settings-and-memberships.md
- [x] specs/0026-guestlists-and-custom-fields.md
- [x] specs/0027-items.md
- [x] specs/0028-event-create-and-lifecycle.md
- [x] specs/0029-attendees-custom-field-values-and-basic-item-assignment.md
- [x] specs/0030-workspace-partners-and-partner-contacts.md
- [x] specs/0031-event-templates-foundation.md
- [x] specs/0032-partner-orders-and-internal-review.md
- [x] specs/0033-external-order-portal.md
- [x] storybook-component-checklist.md
- [x] superpowers/plans/2026-05-25-create-event-design-fidelity.md
- [x] superpowers/specs/2026-05-12-seeder-workspace-invitations-design.md
- [x] tasks/0001-core-foundation/01-database-schema-and-migrations.md
- [x] tasks/0001-core-foundation/02-seed-roles-and-permissions.md
- [x] tasks/0001-core-foundation/03-repository-layer.md
- [x] tasks/0001-core-foundation/04-permission-helpers.md
- [x] tasks/0001-core-foundation/05-graphql-sdl.md
- [x] tasks/0001-core-foundation/06-workspace-resolvers.md
- [x] tasks/0001-core-foundation/07-invitation-resolvers.md
- [x] tasks/0001-core-foundation/08-event-resolvers.md
- [x] tasks/0001-core-foundation/09-activity-log-integration.md
- [x] tasks/0001-core-foundation/10-api-tests-and-hardening.md
- [x] tasks/0001-core-foundation/README.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/01-backend-surface-for-dashboard-shell.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/02-dashboard-app-skeleton-and-router.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/03-shared-visual-primitives-and-data-display.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/04-auth-routes-and-index-redirect.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/05-invitation-acceptance-flow.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/06-workspace-onboarding-and-creation.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/07-authenticated-shell-and-workspace-route-boundary.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/08-events-index-and-placeholder-pages.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/09-i18n-accessibility-and-polish.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/10-tests-and-hardening.md
- [x] tasks/0002-dashboard-shell-and-workspace-navigation/README.md
- [x] tasks/0004-files-and-media/00-spec-and-domain-alignment.md
- [x] tasks/0004-files-and-media/01-storage-and-config.md
- [x] tasks/0004-files-and-media/02-database-repository-and-migration.md
- [x] tasks/0004-files-and-media/03-graphql-schema-and-module-scaffold.md
- [x] tasks/0004-files-and-media/04-upload-flow.md
- [x] tasks/0004-files-and-media/05-linking-query-and-delete-flow.md
- [x] tasks/0004-files-and-media/06-dashboard-upload-integration.md
- [x] tasks/0004-files-and-media/07-tests-docs-and-hardening.md
- [x] tasks/0004-files-and-media/README.md
- [x] tasks/0005-workspace-settings/01-settings-layout-and-index-route.md
- [x] tasks/0005-workspace-settings/02-workspace-settings-graphql-documents-and-hooks.md
- [x] tasks/0005-workspace-settings/03-workspace-identity-form-ui.md
- [x] tasks/0005-workspace-settings/04-slug-change-confirmation-and-route-replace.md
- [x] tasks/0005-workspace-settings/05-workspace-logo-integration.md
- [x] tasks/0005-workspace-settings/06-time-region-and-danger-zone-placeholders.md
- [x] tasks/0005-workspace-settings/07-i18n-accessibility-polish.md
- [x] tasks/0005-workspace-settings/08-dashboard-tests.md
- [x] tasks/0005-workspace-settings/implementation-handoff.md
- [x] tasks/0005-workspace-settings/README.md
- [x] tasks/0006-workspace-members-and-invitations/01-backend-read-fields-sdl.md
- [x] tasks/0006-workspace-members-and-invitations/02-repository-batch-helpers-and-dataloaders.md
- [x] tasks/0006-workspace-members-and-invitations/03-dashboard-graphql-documents-and-hooks.md
- [x] tasks/0006-workspace-members-and-invitations/04-members-list-page.md
- [x] tasks/0006-workspace-members-and-invitations/05-invite-member-dialog.md
- [x] tasks/0006-workspace-members-and-invitations/06-member-detail-drawer-details-tab.md
- [x] tasks/0006-workspace-members-and-invitations/07-event-access-editor.md
- [x] tasks/0006-workspace-members-and-invitations/08-member-activity-tab.md
- [x] tasks/0006-workspace-members-and-invitations/09-remove-member-flow.md
- [x] tasks/0006-workspace-members-and-invitations/10-i18n-accessibility-polish.md
- [x] tasks/0006-workspace-members-and-invitations/11-backend-tests.md
- [x] tasks/0006-workspace-members-and-invitations/12-dashboard-tests.md
- [x] tasks/0006-workspace-members-and-invitations/implementation-handoff.md
- [x] tasks/0006-workspace-members-and-invitations/README.md
- [x] tasks/0007-workspace-roles-and-permissions/01-backend-read-fields-sdl.md
- [x] tasks/0007-workspace-roles-and-permissions/02-repository-batch-helpers-and-dataloaders.md
- [x] tasks/0007-workspace-roles-and-permissions/03-dashboard-graphql-documents-and-hooks.md
- [x] tasks/0007-workspace-roles-and-permissions/04-roles-list-and-detail-read-only.md
- [x] tasks/0007-workspace-roles-and-permissions/05-create-and-duplicate-role.md
- [x] tasks/0007-workspace-roles-and-permissions/06-custom-role-overview-edit.md
- [x] tasks/0007-workspace-roles-and-permissions/07-permission-editor.md
- [x] tasks/0007-workspace-roles-and-permissions/08-assigned-users-tab.md
- [x] tasks/0007-workspace-roles-and-permissions/09-assign-user-from-role-detail.md
- [x] tasks/0007-workspace-roles-and-permissions/10-delete-and-restore-role.md
- [x] tasks/0007-workspace-roles-and-permissions/11-i18n-accessibility-polish.md
- [x] tasks/0007-workspace-roles-and-permissions/12-backend-tests.md
- [x] tasks/0007-workspace-roles-and-permissions/13-dashboard-tests.md
- [x] tasks/0007-workspace-roles-and-permissions/implementation-handoff.md
- [x] tasks/0007-workspace-roles-and-permissions/README.md
- [x] tasks/0008-workspace-invitation-event-grants/01-amend-existing-specs.md
- [x] tasks/0008-workspace-invitation-event-grants/02-backend-validation-and-materialization.md
- [x] tasks/0008-workspace-invitation-event-grants/03-activity-metadata-extension.md
- [x] tasks/0008-workspace-invitation-event-grants/04-dashboard-invite-dialog-event-access.md
- [x] tasks/0008-workspace-invitation-event-grants/05-dashboard-invitation-drawer-stale-classification.md
- [x] tasks/0008-workspace-invitation-event-grants/06-inline-edit-consistency.md
- [x] tasks/0008-workspace-invitation-event-grants/07-backend-tests.md
- [x] tasks/0008-workspace-invitation-event-grants/08-dashboard-tests.md
- [x] tasks/0008-workspace-invitation-event-grants/README.md
- [x] tasks/0009-user-account-and-profile/01-backend-update-me-mutation.md
- [x] tasks/0009-user-account-and-profile/02-dashboard-graphql-documents-and-hooks.md
- [x] tasks/0009-user-account-and-profile/03-global-account-dialog-mount-and-search-state.md
- [x] tasks/0009-user-account-and-profile/04-account-dialog-shell-and-tab-routing.md
- [x] tasks/0009-user-account-and-profile/05-profile-tab-content.md
- [x] tasks/0009-user-account-and-profile/06-avatar-control.md
- [x] tasks/0009-user-account-and-profile/07-placeholder-tab-panels.md
- [x] tasks/0009-user-account-and-profile/08-user-menu-account-link.md
- [x] tasks/0009-user-account-and-profile/09-i18n-accessibility-polish.md
- [x] tasks/0009-user-account-and-profile/10-backend-tests.md
- [x] tasks/0009-user-account-and-profile/11-dashboard-tests.md
- [x] tasks/0009-user-account-and-profile/README.md
- [x] tasks/0010-transactional-email-infrastructure/01-config-and-env.md
- [x] tasks/0010-transactional-email-infrastructure/02-mailer-interface-and-transports.md
- [x] tasks/0010-transactional-email-infrastructure/03-invitation-email-template.md
- [x] tasks/0010-transactional-email-infrastructure/04-wire-invitation-mutation.md
- [x] tasks/0010-transactional-email-infrastructure/05-logging-and-redaction.md
- [x] tasks/0010-transactional-email-infrastructure/06-backend-tests.md
- [x] tasks/0010-transactional-email-infrastructure/07-sensitive-token-outbox.md
- [x] tasks/0010-transactional-email-infrastructure/README.md
- [x] tasks/0011-password-reset-and-password-change/01-data-model-and-migration.md
- [x] tasks/0011-password-reset-and-password-change/02-token-helpers-and-config.md
- [x] tasks/0011-password-reset-and-password-change/03-auth-session-repository-work.md
- [x] tasks/0011-password-reset-and-password-change/04-graphql-sdl-and-resolvers.md
- [x] tasks/0011-password-reset-and-password-change/05-email-outbox-integration.md
- [x] tasks/0011-password-reset-and-password-change/06-rate-limiting.md
- [x] tasks/0011-password-reset-and-password-change/07-dashboard-graphql-and-hooks.md
- [x] tasks/0011-password-reset-and-password-change/08-dashboard-routes-and-forms.md
- [x] tasks/0011-password-reset-and-password-change/09-i18n.md
- [x] tasks/0011-password-reset-and-password-change/10-tests.md
- [x] tasks/0011-password-reset-and-password-change/11-docs-rollout-manual-qa.md
- [x] tasks/0011-password-reset-and-password-change/README.md
- [x] tasks/0012-session-management/01-graphql-sdl.md
- [x] tasks/0012-session-management/02-repository-helpers.md
- [x] tasks/0012-session-management/03-resolvers-and-mapper.md
- [x] tasks/0012-session-management/04-dashboard-graphql-and-hooks.md
- [x] tasks/0012-session-management/05-active-sessions-card.md
- [x] tasks/0012-session-management/06-i18n-and-accessibility.md
- [x] tasks/0012-session-management/07-backend-tests.md
- [x] tasks/0012-session-management/08-dashboard-tests.md
- [x] tasks/0012-session-management/README.md
- [x] tasks/0013-workspace-activity-feed/01-graphql-sdl-and-input.md
- [x] tasks/0013-workspace-activity-feed/02-repository-and-query-builder.md
- [x] tasks/0013-workspace-activity-feed/03-resolver-and-cursor.md
- [x] tasks/0013-workspace-activity-feed/04-dashboard-graphql-and-hooks.md
- [x] tasks/0013-workspace-activity-feed/05-shared-activity-helpers-promotion.md
- [x] tasks/0013-workspace-activity-feed/06-activity-page-and-filters.md
- [x] tasks/0013-workspace-activity-feed/07-sidebar-nav-entry.md
- [x] tasks/0013-workspace-activity-feed/08-i18n-and-accessibility.md
- [x] tasks/0013-workspace-activity-feed/09-backend-tests.md
- [x] tasks/0013-workspace-activity-feed/10-dashboard-tests.md
- [x] tasks/0013-workspace-activity-feed/README.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/01-amend-existing-docs.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/02-backend-leave-workspace.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/03-backend-transfer-ownership.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/04-backend-tests.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/05-dashboard-leave-affordance.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/06-dashboard-transfer-affordance.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/07-shell-leave-workspace-menu-item.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/08-i18n-and-accessibility.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/09-dashboard-tests.md
- [x] tasks/0014-member-self-leave-and-ownership-transfer/README.md
- [x] tasks/0015-workspace-deactivation-and-deletion/01-amend-existing-docs.md
- [x] tasks/0015-workspace-deactivation-and-deletion/02-backend-schema-migration.md
- [x] tasks/0015-workspace-deactivation-and-deletion/03-backend-central-workspace-status-guard.md
- [x] tasks/0015-workspace-deactivation-and-deletion/04-backend-deactivate-workspace-mutation.md
- [x] tasks/0015-workspace-deactivation-and-deletion/05-backend-restore-workspace-mutation-and-read.md
- [x] tasks/0015-workspace-deactivation-and-deletion/06-backend-amend-invitation-leave-transfer.md
- [x] tasks/0015-workspace-deactivation-and-deletion/07-backend-deactivation-email.md
- [x] tasks/0015-workspace-deactivation-and-deletion/08-backend-tests.md
- [x] tasks/0015-workspace-deactivation-and-deletion/09-dashboard-graphql-and-hooks.md
- [x] tasks/0015-workspace-deactivation-and-deletion/10-dashboard-danger-zone-deactivate.md
- [x] tasks/0015-workspace-deactivation-and-deletion/11-dashboard-workspace-switcher-closed-section.md
- [x] tasks/0015-workspace-deactivation-and-deletion/12-dashboard-restore-surface.md
- [x] tasks/0015-workspace-deactivation-and-deletion/13-i18n-and-accessibility.md
- [x] tasks/0015-workspace-deactivation-and-deletion/14-dashboard-tests.md
- [x] tasks/0015-workspace-deactivation-and-deletion/15-manual-qa.md
- [x] tasks/0015-workspace-deactivation-and-deletion/README.md
- [x] tasks/0016-workspace-default-preferences/01-amend-existing-docs.md
- [x] tasks/0016-workspace-default-preferences/02-backend-schema-and-enum.md
- [x] tasks/0016-workspace-default-preferences/03-validation-package.md
- [x] tasks/0016-workspace-default-preferences/04-backend-graphql-sdl-and-codegen.md
- [x] tasks/0016-workspace-default-preferences/05-backend-timezone-validation-helper.md
- [x] tasks/0016-workspace-default-preferences/06-backend-update-workspace-wiring.md
- [x] tasks/0016-workspace-default-preferences/07-backend-tests.md
- [x] tasks/0016-workspace-default-preferences/08-dashboard-graphql-and-hooks.md
- [x] tasks/0016-workspace-default-preferences/09-dashboard-time-region-section.md
- [x] tasks/0016-workspace-default-preferences/10-dashboard-formatting-helpers.md
- [x] tasks/0016-workspace-default-preferences/11-i18n-and-accessibility.md
- [x] tasks/0016-workspace-default-preferences/12-dashboard-tests.md
- [x] tasks/0016-workspace-default-preferences/13-manual-qa.md
- [x] tasks/0016-workspace-default-preferences/README.md
- [x] tasks/0017-email-verification/00-spec-design-alignment.md
- [x] tasks/0017-email-verification/01-backend-schema-migration.md
- [x] tasks/0017-email-verification/02-backend-token-mechanism-and-repo.md
- [x] tasks/0017-email-verification/03-backend-request-and-verify-mutations.md
- [x] tasks/0017-email-verification/04-backend-register-auto-send-hook.md
- [x] tasks/0017-email-verification/05-email-template-url-builder-i18n.md
- [x] tasks/0017-email-verification/06-dashboard-profile-tab.md
- [x] tasks/0017-email-verification/07-verification-landing-route.md
- [x] tasks/0017-email-verification/08-tests-and-manual-qa.md
- [x] tasks/0017-email-verification/README.md
- [x] tasks/0018-google-oauth-social-sign-in/00-decisions-and-spec-cleanup.md
- [x] tasks/0018-google-oauth-social-sign-in/01-prep-account-tab-and-auth-identities-repo.md
- [x] tasks/0018-google-oauth-social-sign-in/02-oauth-config-env-and-csp.md
- [x] tasks/0018-google-oauth-social-sign-in/03-oauth-state-and-token-verification.md
- [x] tasks/0018-google-oauth-social-sign-in/04-google-oauth-start-and-callback-routes.md
- [x] tasks/0018-google-oauth-social-sign-in/05-auth-identity-linking-helpers.md
- [x] tasks/0018-google-oauth-social-sign-in/06-graphql-user-google-identity-and-disconnect.md
- [x] tasks/0018-google-oauth-social-sign-in/07-google-avatar-import.md
- [x] tasks/0018-google-oauth-social-sign-in/08-dashboard-auth-buttons-and-callback-ui.md
- [x] tasks/0018-google-oauth-social-sign-in/09-account-dialog-google-tab.md
- [x] tasks/0018-google-oauth-social-sign-in/10-invitation-acceptance-google-flow.md
- [x] tasks/0018-google-oauth-social-sign-in/11-tests-observability-and-rollout.md
- [x] tasks/0018-google-oauth-social-sign-in/README.md
- [x] tasks/0019-transactional-email-preferences/00-spec-cleanup-and-decision-locking.md
- [x] tasks/0019-transactional-email-preferences/01-data-model-and-migration.md
- [x] tasks/0019-transactional-email-preferences/02-server-catalog-and-stable-type-parser.md
- [x] tasks/0019-transactional-email-preferences/03-repository-and-model-functions.md
- [x] tasks/0019-transactional-email-preferences/04-graphql-schema-resolvers-codegen.md
- [x] tasks/0019-transactional-email-preferences/05-enqueue-preference-enforcement.md
- [x] tasks/0019-transactional-email-preferences/06-unsubscribe-token-and-route.md
- [x] tasks/0019-transactional-email-preferences/07-i18n.md
- [x] tasks/0019-transactional-email-preferences/08-email-footer-links.md
- [x] tasks/0019-transactional-email-preferences/09-dashboard-graphql-documents-and-hooks.md
- [x] tasks/0019-transactional-email-preferences/10-account-tab-nav-refactor.md
- [x] tasks/0019-transactional-email-preferences/11-notifications-tab-ui.md
- [x] tasks/0019-transactional-email-preferences/12-topbar-bell-hide-or-remove.md
- [x] tasks/0019-transactional-email-preferences/13-backend-tests.md
- [x] tasks/0019-transactional-email-preferences/14-email-package-tests.md
- [x] tasks/0019-transactional-email-preferences/15-dashboard-tests.md
- [x] tasks/0019-transactional-email-preferences/16-manual-qa-checklist.md
- [x] tasks/0019-transactional-email-preferences/README.md
- [x] tasks/0020-billing-and-subscription-mvp/01-docs-amendments.md
- [x] tasks/0020-billing-and-subscription-mvp/02-backend-schema-migration.md
- [x] tasks/0020-billing-and-subscription-mvp/03-backend-plan-catalog-and-shell.md
- [x] tasks/0020-billing-and-subscription-mvp/04-backend-permissions-and-graphql-reads.md
- [x] tasks/0020-billing-and-subscription-mvp/05-backend-stripe-sdk-and-checkout.md
- [x] tasks/0020-billing-and-subscription-mvp/06-backend-stripe-customer-portal.md
- [x] tasks/0020-billing-and-subscription-mvp/07-backend-stripe-webhook-route.md
- [x] tasks/0020-billing-and-subscription-mvp/08-backend-cancel-reactivate.md
- [x] tasks/0020-billing-and-subscription-mvp/09-backend-billing-emails.md
- [x] tasks/0020-billing-and-subscription-mvp/10-backend-workspace-lifecycle-wiring.md
- [x] tasks/0020-billing-and-subscription-mvp/11-backend-csp-stripe-allowlist.md
- [x] tasks/0020-billing-and-subscription-mvp/12-backend-tests-and-stripe-cli.md
- [x] tasks/0020-billing-and-subscription-mvp/13-dashboard-graphql-and-hooks.md
- [x] tasks/0020-billing-and-subscription-mvp/14-dashboard-in-app-upgrade-page.md
- [x] tasks/0020-billing-and-subscription-mvp/15-dashboard-billing-settings-page.md
- [x] tasks/0020-billing-and-subscription-mvp/16-dashboard-stripe-redirect-wiring.md
- [x] tasks/0020-billing-and-subscription-mvp/17-dashboard-i18n-and-accessibility.md
- [x] tasks/0020-billing-and-subscription-mvp/18-dashboard-tests.md
- [x] tasks/0020-billing-and-subscription-mvp/19-manual-qa-with-stripe-test-mode.md
- [x] tasks/0020-billing-and-subscription-mvp/20-dashboard-change-plan-modal.md
- [x] tasks/0020-billing-and-subscription-mvp/21-dashboard-billing-success-and-pending-webhook.md
- [x] tasks/0020-billing-and-subscription-mvp/22-backend-change-plan-mutation.md
- [x] tasks/0020-billing-and-subscription-mvp/23-backend-billing-action-outbox.md
- [x] tasks/0020-billing-and-subscription-mvp/24-design-qa-checklist.md
- [x] tasks/0020-billing-and-subscription-mvp/25-backend-billing-summary-snapshot.md
- [x] tasks/0020-billing-and-subscription-mvp/README.md
- [x] tasks/0021-csrf-hardening/01-docs-amendments.md
- [x] tasks/0021-csrf-hardening/02-backend-token-generator-and-cookie-lifecycle.md
- [x] tasks/0021-csrf-hardening/03-backend-csrf-middleware-and-exempt-list.md
- [x] tasks/0021-csrf-hardening/04-backend-tests.md
- [x] tasks/0021-csrf-hardening/05-dashboard-urql-exchange-and-header.md
- [x] tasks/0021-csrf-hardening/06-dashboard-tests.md
- [x] tasks/0021-csrf-hardening/07-rollout-and-manual-qa.md
- [x] tasks/0021-csrf-hardening/README.md
- [x] tasks/0022-plan-limits-and-enforcement/01-docs-amendments.md
- [x] tasks/0022-plan-limits-and-enforcement/02-backend-entitlements-service-implementation.md
- [x] tasks/0022-plan-limits-and-enforcement/03-backend-recompute-over-limit-and-reconciliation.md
- [x] tasks/0022-plan-limits-and-enforcement/04-backend-mutation-enforcement-members.md
- [x] tasks/0022-plan-limits-and-enforcement/05-backend-mutation-enforcement-events-stubs.md
- [x] tasks/0022-plan-limits-and-enforcement/06-backend-downgrade-overrun-helper.md
- [x] tasks/0022-plan-limits-and-enforcement/07-backend-tests-event-day-reliability.md
- [x] tasks/0022-plan-limits-and-enforcement/08-dashboard-upgrade-prompts.md
- [x] tasks/0022-plan-limits-and-enforcement/09-dashboard-downgrade-confirmation-dialog.md
- [x] tasks/0022-plan-limits-and-enforcement/10-dashboard-i18n-tests-and-manual-qa.md
- [x] tasks/0022-plan-limits-and-enforcement/README.md
- [x] tasks/0023-account-email-change/01-docs-amendments.md
- [x] tasks/0023-account-email-change/02-backend-schema-migration.md
- [x] tasks/0023-account-email-change/03-backend-token-mechanism.md
- [x] tasks/0023-account-email-change/04-backend-request-email-change.md
- [x] tasks/0023-account-email-change/05-backend-confirm-email-change.md
- [x] tasks/0023-account-email-change/06-backend-cancel-email-change.md
- [x] tasks/0023-account-email-change/07-backend-email-templates.md
- [x] tasks/0023-account-email-change/08-backend-tests.md
- [x] tasks/0023-account-email-change/09-dashboard-ui-i18n-tests-and-qa.md
- [x] tasks/0023-account-email-change/README.md
- [x] tasks/0024-event-dashboard-shell-and-routing/01-spec-and-docs-finalization.md
- [x] tasks/0024-event-dashboard-shell-and-routing/02-event-slug-helper-and-reserved-set.md
- [x] tasks/0024-event-dashboard-shell-and-routing/03-migration-a-slug-column-and-repo-methods.md
- [x] tasks/0024-event-dashboard-shell-and-routing/04-create-update-slug-write-path.md
- [x] tasks/0024-event-dashboard-shell-and-routing/05-backfill-event-slugs.md
- [x] tasks/0024-event-dashboard-shell-and-routing/06-migration-b-slug-not-null.md
- [x] tasks/0024-event-dashboard-shell-and-routing/07-event-by-slug-query-and-output-field.md
- [x] tasks/0024-event-dashboard-shell-and-routing/08-dashboard-event-by-slug-document-and-hook.md
- [x] tasks/0024-event-dashboard-shell-and-routing/09-route-migration-and-uuid-redirect.md
- [x] tasks/0024-event-dashboard-shell-and-routing/10-event-shell-layout-and-context.md
- [x] tasks/0024-event-dashboard-shell-and-routing/11-event-nav-and-placeholder-standard.md
- [x] tasks/0024-event-dashboard-shell-and-routing/12-dashboard-logic-tests-and-qa.md
- [x] tasks/0024-event-dashboard-shell-and-routing/13-verification-and-cleanup.md
- [x] tasks/0024-event-dashboard-shell-and-routing/README.md
- [x] tasks/0025-event-settings-and-memberships/00-decision-locking-and-spec-alignment.md
- [x] tasks/0025-event-settings-and-memberships/01-backend-permission-and-membership-hardening.md
- [x] tasks/0025-event-settings-and-memberships/02-backend-update-event-regression-tests.md
- [x] tasks/0025-event-settings-and-memberships/03-dashboard-helper-models-and-tests.md
- [x] tasks/0025-event-settings-and-memberships/04-dashboard-settings-form-description-location.md
- [x] tasks/0025-event-settings-and-memberships/05-dashboard-event-dates-hook-save-state.md
- [x] tasks/0025-event-settings-and-memberships/06-dashboard-presentational-event-form-components.md
- [x] tasks/0025-event-settings-and-memberships/07-dashboard-general-settings-v2-composition.md
- [x] tasks/0025-event-settings-and-memberships/08-dashboard-memberships-regression-and-access-polish.md
- [x] tasks/0025-event-settings-and-memberships/09-i18n-codegen-and-cleanup.md
- [x] tasks/0025-event-settings-and-memberships/10-focused-tests-and-manual-qa.md
- [x] tasks/0025-event-settings-and-memberships/11-final-verification-and-handoff.md
- [x] tasks/0025-event-settings-and-memberships/README.md
- [x] tasks/0026-guestlists-and-custom-fields/01-spec-finalization.md
- [x] tasks/0026-guestlists-and-custom-fields/02-validation-and-enums.md
- [x] tasks/0026-guestlists-and-custom-fields/03-schema-and-repositories.md
- [x] tasks/0026-guestlists-and-custom-fields/04-graphql-sdl-and-codegen.md
- [x] tasks/0026-guestlists-and-custom-fields/05-resolvers-and-dataloaders.md
- [x] tasks/0026-guestlists-and-custom-fields/06-permissions-and-activity.md
- [x] tasks/0026-guestlists-and-custom-fields/07-dashboard-gql-and-hooks.md
- [x] tasks/0026-guestlists-and-custom-fields/08-dashboard-list-and-drawer.md
- [x] tasks/0026-guestlists-and-custom-fields/09-dashboard-custom-fields-editor.md
- [x] tasks/0026-guestlists-and-custom-fields/10-tests-and-manual-qa.md
- [x] tasks/0026-guestlists-and-custom-fields/11-verification-and-cleanup.md
- [x] tasks/0026-guestlists-and-custom-fields/README.md
- [x] tasks/0027-items/01-spec-finalization.md
- [x] tasks/0027-items/02-validation-and-enums.md
- [x] tasks/0027-items/03-schema-and-repositories.md
- [x] tasks/0027-items/04-graphql-sdl-and-codegen.md
- [x] tasks/0027-items/05-resolvers-and-dataloaders.md
- [x] tasks/0027-items/06-permissions-and-activity.md
- [x] tasks/0027-items/07-dashboard-gql-and-hooks.md
- [x] tasks/0027-items/08-dashboard-list-and-drawer.md
- [x] tasks/0027-items/09-tests-and-manual-qa.md
- [x] tasks/0027-items/10-verification-and-cleanup.md
- [x] tasks/0027-items/README.md
- [x] tasks/0028-event-create-and-lifecycle/01-spec-finalization.md
- [x] tasks/0028-event-create-and-lifecycle/02-validation-package.md
- [x] tasks/0028-event-create-and-lifecycle/03-backend-mutation.md
- [x] tasks/0028-event-create-and-lifecycle/04-event-activated-activity.md
- [x] tasks/0028-event-create-and-lifecycle/05-dashboard-gql-and-hook.md
- [x] tasks/0028-event-create-and-lifecycle/06-page-shell-and-layout.md
- [x] tasks/0028-event-create-and-lifecycle/07-event-basics-section.md
- [x] tasks/0028-event-create-and-lifecycle/08-dates-section.md
- [x] tasks/0028-event-create-and-lifecycle/09-guestlists-section.md
- [x] tasks/0028-event-create-and-lifecycle/10-items-section.md
- [x] tasks/0028-event-create-and-lifecycle/11-bottom-action-and-readiness.md
- [x] tasks/0028-event-create-and-lifecycle/12-mobile-responsive.md
- [x] tasks/0028-event-create-and-lifecycle/13-lifecycle-actions-in-shell.md
- [x] tasks/0028-event-create-and-lifecycle/14-copy-from-existing-event.md
- [x] tasks/0028-event-create-and-lifecycle/15-tests-and-manual-qa.md
- [x] tasks/0028-event-create-and-lifecycle/16-verification-and-cleanup.md
- [x] tasks/0028-event-create-and-lifecycle/README.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/01-implementation-readiness-and-scope-decisions.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/02-validation-and-enums.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/03-schema-and-repositories.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/04-permissions-and-activity.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/05-graphql-sdl-and-codegen.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/06-dataloaders-field-resolvers-and-queries.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/06a-attendee-status-group-counts.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/07-attendee-crud-status-and-soft-delete-mutations.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/08-value-note-related-and-assigned-item-mutations.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09-dashboard-gql-and-hooks.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09a-datatable-generic-virtualization.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09b-datatable-generic-grouping.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/10-attendee-surface-shell-list-and-states.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/11-attendee-create-and-edit-forms.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/12-detail-drawer-routing-details-and-fields-tabs.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/13-items-notes-related-and-activity-tabs.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/14-permission-archived-mobile-and-accessibility.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/15-tests-and-manual-qa.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/16-verification-and-cleanup.md
- [x] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/README.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/00-implementation-plan.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/01-implementation-readiness-and-scope-decisions.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/02-validation-and-enums.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/03-schema-and-repositories.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/04-permissions-and-activity.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/05-graphql-sdl-and-codegen.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/06-dataloaders-field-resolvers-and-queries.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/07-partner-mutations.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/08-partner-contact-mutations.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/09-dashboard-gql-and-hooks.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/10-partner-surface-shell-list-and-states.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/11-create-and-edit-partner-forms.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/12-detail-drawer-details-and-activity-tabs.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/13-contacts-tab-and-contact-management.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/14-permission-archived-mobile-and-accessibility.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/15-tests-and-manual-qa.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/16-verification-and-cleanup.md
- [x] tasks/0030-workspace-partners-and-partner-contacts/README.md
- [x] tasks/status-audit.md

### Assets

- [x] designs/account/account-dialog.google-account.png
- [x] designs/account/account-dialog.notifications.png
- [x] designs/account/account-dialog.password.png
- [x] designs/account/account-dialog.profile.change-email.png
- [x] designs/account/account-dialog.profile.dirty.png
- [x] designs/account/account-dialog.profile.mobile.png
- [x] designs/account/account-dialog.profile.png
- [x] designs/account/account-dialog.sessions.png
- [x] designs/activity/activity-list.error.png
- [x] designs/activity/activity-list.filter.png
- [x] designs/activity/activity-list.loading.png
- [x] designs/activity/activity-list.no-results.png
- [x] designs/activity/activity-list.png
- [x] designs/attendees/component-inventory.html
- [x] designs/attendees/component-inventory.png
- [x] designs/attendees/components/AssignedItemRow.html
- [x] designs/attendees/components/AssignedItemRow.png
- [x] designs/attendees/components/AssignedItemsSection.html
- [x] designs/attendees/components/AssignedItemsSection.png
- [x] designs/attendees/components/AttendeeDetailHeader.html
- [x] designs/attendees/components/AttendeeDetailHeader.png
- [x] designs/attendees/components/AttendeeGroup.html
- [x] designs/attendees/components/AttendeeGroup.png
- [x] designs/attendees/components/AttendeeRow.html
- [x] designs/attendees/components/AttendeeRow.png
- [x] designs/attendees/components/AttendeesToolbar.html
- [x] designs/attendees/components/AttendeesToolbar.png
- [x] designs/attendees/components/DetailActionBar.html
- [x] designs/attendees/components/DetailActionBar.png
- [x] designs/attendees/components/DetailTabs.html
- [x] designs/attendees/components/DetailTabs.png
- [x] designs/attendees/components/EmptyState.html
- [x] designs/attendees/components/EmptyState.png
- [x] designs/attendees/components/FilterChip.html
- [x] designs/attendees/components/FilterChip.png
- [x] designs/attendees/components/IssuedItemRow.html
- [x] designs/attendees/components/IssuedItemRow.png
- [x] designs/attendees/components/QuickFields.html
- [x] designs/attendees/components/QuickFields.png
- [x] designs/attendees/components/SkeletonState.html
- [x] designs/attendees/components/SkeletonState.png
- [x] designs/attendees/components/StatusBadge-StatusIcon.html
- [x] designs/attendees/components/StatusBadge-StatusIcon.png
- [x] designs/attendees/design-tokens.html
- [x] designs/attendees/design-tokens.png
- [x] designs/attendees/screens/batch-selection.html
- [x] designs/attendees/screens/batch-selection.png
- [x] designs/attendees/screens/detail.html
- [x] designs/attendees/screens/detail.png
- [x] designs/attendees/screens/empty-search.html
- [x] designs/attendees/screens/empty-search.png
- [x] designs/attendees/screens/list.html
- [x] designs/attendees/screens/list.png
- [x] designs/attendees/screens/mobile-detail.html
- [x] designs/attendees/screens/mobile-detail.png
- [x] designs/attendees/screens/mobile-filters.html
- [x] designs/attendees/screens/mobile-filters.png
- [x] designs/attendees/screens/mobile-list.png
- [x] designs/attendees/screens/tablet-detail.html
- [x] designs/attendees/screens/tablet-detail.png
- [x] designs/attendees/screens/tablet-list.html
- [x] designs/attendees/screens/tablet-list.png
- [x] designs/attendees/states/empty-loading.html
- [x] designs/attendees/states/empty-loading.png
- [x] designs/attendees/states/interaction-states.html
- [x] designs/attendees/states/interaction-states.png
- [x] designs/attendees/storybook-notes.html
- [x] designs/attendees/storybook-notes.png
- [x] designs/auth/choose-workspace.mobile.png
- [x] designs/auth/choose-workspace.png
- [x] designs/auth/create-account.png
- [x] designs/auth/create-organization.png
- [x] designs/auth/forgot-password.png
- [x] designs/auth/forgot-password.sent.png
- [x] designs/auth/invite.acceptance.png
- [x] designs/auth/invite.sign-in-to-accept.png
- [x] designs/auth/invite.unavailable.png
- [x] designs/auth/login.error.png
- [x] designs/auth/login.loading.png
- [x] designs/auth/login.mobile.png
- [x] designs/auth/login.png
- [x] designs/auth/reset-password.png
- [x] designs/auth/reset-password.success.png
- [x] designs/billing/billing-success.html
- [x] designs/billing/billing-success.mobile.html
- [x] designs/billing/billing-success.mobile.png
- [x] designs/billing/billing-success.pending-webhook.html
- [x] designs/billing/billing-success.pending-webhook.png
- [x] designs/billing/billing-success.png
- [x] designs/billing/change-plan.free-to-pro.html
- [x] designs/billing/change-plan.free-to-pro.png
- [x] designs/billing/change-plan.pro-to-enterprise.html
- [x] designs/billing/change-plan.pro-to-enterprise.png
- [x] designs/billing/change-plan.pro-to-free.html
- [x] designs/billing/change-plan.pro-to-free.mobile.html
- [x] designs/billing/change-plan.pro-to-free.mobile.png
- [x] designs/billing/change-plan.pro-to-free.png
- [x] designs/billing/change-plan.pro-to-scale.html
- [x] designs/billing/change-plan.pro-to-scale.mobile.html
- [x] designs/billing/change-plan.pro-to-scale.mobile.png
- [x] designs/billing/change-plan.pro-to-scale.png
- [x] designs/billing/current-plan.free.limits-reaching.html
- [x] designs/billing/current-plan.free.limits-reaching.png
- [x] designs/billing/current-plan.free.mobile.html
- [x] designs/billing/current-plan.free.mobile.png
- [x] designs/billing/current-plan.loading.html
- [x] designs/billing/current-plan.loading.png
- [x] designs/billing/current-plan.pro-yearly.html
- [x] designs/billing/current-plan.pro-yearly.mobile.html
- [x] designs/billing/current-plan.pro-yearly.mobile.png
- [x] designs/billing/current-plan.pro-yearly.png
- [x] designs/billing/current-plan.pro.overdue.html
- [x] designs/billing/current-plan.pro.overdue.png
- [x] designs/billing/current-plan.pro.overlimit.html
- [x] designs/billing/current-plan.pro.overlimit.png
- [x] designs/billing/current-plan.readonly.html
- [x] designs/billing/current-plan.readonly.png
- [x] designs/billing/current-plan.scale-yearly.html
- [x] designs/billing/current-plan.scale-yearly.mobile.html
- [x] designs/billing/current-plan.scale-yearly.mobile.png
- [x] designs/billing/current-plan.scale-yearly.png
- [x] designs/billing/current-plan.stripe-portal-retry-open.html
- [x] designs/billing/current-plan.stripe-portal-retry-open.png
- [x] designs/billing/plans-pricing.current-pro-yearly.html
- [x] designs/billing/plans-pricing.current-pro-yearly.mobile.html
- [x] designs/billing/plans-pricing.current-pro-yearly.mobile.png
- [x] designs/billing/plans-pricing.current-pro-yearly.png
- [x] designs/billing/plans-pricing.html
- [x] designs/billing/plans-pricing.mobile.html
- [x] designs/billing/plans-pricing.mobile.png
- [x] designs/billing/plans-pricing.png
- [x] designs/coming-soon/404.html
- [x] designs/coming-soon/404.png
- [x] designs/coming-soon/index.png
- [x] designs/create-event/create-event.dates-validation.png
- [x] designs/create-event/create-event.empty.mobile.png
- [x] designs/create-event/create-event.empty.png
- [x] designs/create-event/create-event.filled.mobile.png
- [x] designs/create-event/create-event.filled.png
- [x] designs/emails/buttons.html
- [x] designs/emails/buttons.png
- [x] designs/emails/callouts.html
- [x] designs/emails/callouts.png
- [x] designs/emails/colors.html
- [x] designs/emails/colors.png
- [x] designs/emails/divider-footer-callback.html
- [x] designs/emails/divider-footer-callback.png
- [x] designs/emails/email-verification.html
- [x] designs/emails/email-verification.mobile.png
- [x] designs/emails/email-verification.png
- [x] designs/emails/forgot-password.html
- [x] designs/emails/forgot-password.mobile.png
- [x] designs/emails/forgot-password.png
- [x] designs/emails/main-card.html
- [x] designs/emails/main-card.png
- [x] designs/emails/metadata-mobile.html
- [x] designs/emails/metadata-mobile.png
- [x] designs/emails/mobile-rules.html
- [x] designs/emails/mobile-rules.png
- [x] designs/emails/password-changed.html
- [x] designs/emails/password-changed.mobile.png
- [x] designs/emails/password-changed.png
- [x] designs/emails/shell-header.html
- [x] designs/emails/shell-header.png
- [x] designs/emails/typography.html
- [x] designs/emails/typography.png
- [x] designs/emails/workspace-invitation.html
- [x] designs/emails/workspace-invitation.mobile.png
- [x] designs/emails/workspace-invitation.png
- [x] designs/emails/workspace-ready.html
- [x] designs/emails/workspace-ready.png
- [x] designs/event-settings-guestlists/archived.png
- [x] designs/event-settings-guestlists/custom-fields.png
- [x] designs/event-settings-guestlists/edit-custom-field.png
- [x] designs/event-settings-guestlists/edit-slug.png
- [x] designs/event-settings-guestlists/guestlists.html
- [x] designs/event-settings-guestlists/guestlists.png
- [x] designs/event-settings-guestlists/limit-reached.png
- [x] designs/event-settings-guestlists/view-only.png
- [x] designs/event-settings-items/items.html
- [x] designs/event-settings-items/items.mobile.png
- [x] designs/event-settings-items/items.png
- [x] designs/event-settings-items/items.rules.limits.png
- [x] designs/event-settings-items/items.rules.limits2.mobile.png
- [x] designs/event-settings-items/items.rules.limits2.png
- [x] designs/event-settings-items/items.rules.png
- [x] designs/event-settings-members/members.add-dialog.png
- [x] designs/event-settings-members/members.change-dialog.png
- [x] designs/event-settings-members/members.empty.png
- [x] designs/event-settings-members/members.loading.png
- [x] designs/event-settings-members/members.png
- [x] designs/event-settings-members/members.read-only.png
- [x] designs/events/event-list.empty.png
- [x] designs/events/event-list.loading.png
- [x] designs/events/event-list.no-results.png
- [x] designs/events/event-list.png
- [x] designs/items/archived.html
- [x] designs/items/archived.png
- [x] designs/items/components.html
- [x] designs/items/components.png
- [x] designs/items/components/ItemActionBar.html
- [x] designs/items/components/ItemActionBar.png
- [x] designs/items/components/ItemAssignmentRulesSection.html
- [x] designs/items/components/ItemAssignmentRulesSection.png
- [x] designs/items/components/ItemAvailabilitySection.html
- [x] designs/items/components/ItemAvailabilitySection.png
- [x] designs/items/components/ItemCategoryBadge.html
- [x] designs/items/components/ItemCategoryBadge.png
- [x] designs/items/components/ItemColorPicker.html
- [x] designs/items/components/ItemColorPicker.png
- [x] designs/items/components/ItemEditorPanel.html
- [x] designs/items/components/ItemEditorPanel.png
- [x] designs/items/components/ItemIconPicker.html
- [x] designs/items/components/ItemIconPicker.png
- [x] designs/items/components/ItemIconPreview.html
- [x] designs/items/components/ItemIconPreview.png
- [x] designs/items/components/ItemLimitsSection.html
- [x] designs/items/components/ItemLimitsSection.png
- [x] designs/items/components/ItemMoreActionsMenu.html
- [x] designs/items/components/ItemMoreActionsMenu.png
- [x] designs/items/components/ItemRow.html
- [x] designs/items/components/ItemRow.png
- [x] designs/items/components/ItemsEmptyState.html
- [x] designs/items/components/ItemsEmptyState.png
- [x] designs/items/components/ItemsListHeader.html
- [x] designs/items/components/ItemsListHeader.png
- [x] designs/items/components/ItemsListPanel.html
- [x] designs/items/components/ItemsListPanel.png
- [x] designs/items/components/ItemsSearchAndTabs.html
- [x] designs/items/components/ItemsSearchAndTabs.png
- [x] designs/items/components/ItemsSkeletonState.html
- [x] designs/items/components/ItemsSkeletonState.png
- [x] designs/items/components/ItemStatusBadge.html
- [x] designs/items/components/ItemStatusBadge.png
- [x] designs/items/components/ItemsWorkspaceLayout.html
- [x] designs/items/components/ItemsWorkspaceLayout.png
- [x] designs/items/components/ItemValidationMessage.html
- [x] designs/items/components/ItemValidationMessage.png
- [x] designs/items/components/ItemVisibilitySection.html
- [x] designs/items/components/ItemVisibilitySection.png
- [x] designs/items/create-wide.html
- [x] designs/items/create-wide.png
- [x] designs/items/create.html
- [x] designs/items/create.png
- [x] designs/items/design-tokens/capped-editor.html
- [x] designs/items/design-tokens/capped-editor.png
- [x] designs/items/design-tokens/items-tokens.html
- [x] designs/items/design-tokens/items-tokens.png
- [x] designs/items/detail-mobile.html
- [x] designs/items/detail-mobile.png
- [x] designs/items/detail-rules-mobile.html
- [x] designs/items/detail-rules-mobile.png
- [x] designs/items/detail-rules.html
- [x] designs/items/detail-rules.png
- [x] designs/items/detail-tablet.html
- [x] designs/items/detail-tablet.png
- [x] designs/items/detail-unsaved-changes.html
- [x] designs/items/detail-unsaved-changes.png
- [x] designs/items/detail.html
- [x] designs/items/detail.png
- [x] designs/items/list-empty.png
- [x] designs/items/list-mobile.html
- [x] designs/items/list-mobile.png
- [x] designs/items/list-tablet.html
- [x] designs/items/list-tablet.png
- [x] designs/items/list-ultra-wide.html
- [x] designs/items/list-ultra-wide.png
- [x] designs/items/list-wide.html
- [x] designs/items/list-wide.png
- [x] designs/items/list.html
- [x] designs/items/list.png
- [x] designs/items/mobile-actions-sheet.html
- [x] designs/items/mobile-actions-sheet.png
- [x] designs/items/states/empty-loading.html
- [x] designs/items/states/empty-loading.png
- [x] designs/items/states/interaction-states.html
- [x] designs/items/states/interaction-states.png
- [x] designs/items/storybook-notes/layout-contract.html
- [x] designs/items/storybook-notes/layout-contract.png
- [x] designs/items/storybook-notes/notes.html
- [x] designs/items/storybook-notes/notes.png
- [x] designs/members/members-detail.activity.png
- [x] designs/members/members-detail.assign.png
- [x] designs/members/members-detail.owner.png
- [x] designs/members/members-detail.png
- [x] designs/members/members-list.png
- [x] designs/partners/access-limited.html
- [x] designs/partners/access-limited.png
- [x] designs/partners/add-contact.html
- [x] designs/partners/add-contact.png
- [x] designs/partners/component-gallery.html
- [x] designs/partners/component-gallery.png
- [x] designs/partners/create-partner.html
- [x] designs/partners/create-partner.png
- [x] designs/partners/edit-contact.html
- [x] designs/partners/edit-contact.png
- [x] designs/partners/filtered-empty.html
- [x] designs/partners/filtered-empty.png
- [x] designs/partners/interaction-states.html
- [x] designs/partners/interaction-states.png
- [x] designs/partners/loading.html
- [x] designs/partners/loading.png
- [x] designs/partners/no-partners.html
- [x] designs/partners/no-partners.png
- [x] designs/partners/partners-activity.html
- [x] designs/partners/partners-activity.png
- [x] designs/partners/partners-contacts.html
- [x] designs/partners/partners-contacts.png
- [x] designs/partners/partners-create.html
- [x] designs/partners/partners-create.png
- [x] designs/partners/partners-detail.html
- [x] designs/partners/partners-detail.png
- [x] designs/partners/partners-edit.html
- [x] designs/partners/partners-edit.png
- [x] designs/partners/partners-list.html
- [x] designs/partners/partners-list.png
- [x] designs/partners/partners-restore.html
- [x] designs/partners/partners-restore.png
- [x] designs/roles-permissions/roles-permissions.custom.assigned-users.png
- [x] designs/roles-permissions/roles-permissions.custom.detail.png
- [x] designs/roles-permissions/roles-permissions.custom.permissions.png
- [x] designs/roles-permissions/roles-permissions.system.detail.png
- [x] designs/roles-permissions/roles-permissions.system.permissions.png
- [x] designs/templates/account.html
- [x] designs/templates/activity.html
- [x] designs/templates/auth.html
- [x] designs/templates/create-event.html
- [x] designs/templates/members.html
- [x] designs/templates/roles-permissions.html
- [x] designs/templates/workspace-settings.html
- [x] designs/workspace/settings.png

## Excluded Files

- None.

## Batch Notes

- Reviewed the tracked docs/design/task/spec set under the shared docs template, with targeted stale-reference scans for the web/infra/generated-artifact changes completed in this refactor.
- Updated `docs/architecture/seo-marketing.md` so `PUBLIC_SITE_ENV` is documented as an environment label, not an indexing switch.
- Updated `docs/dev/operating-manual.md` and `docs/ai/agents/parallel-coordination.md` to include `apps/web/src/routeTree.gen.ts` in generated route-tree guidance.
- Validation passed: `pnpm ai:check` and `pnpm verify:fast`.

## Area Verification

- [x] Docs checked against canonical sources and code where relevant
- [x] Terminology and command examples reviewed
- [x] Outdated instructions removed or flagged
- [x] No invented product behavior, schema, permissions, or lifecycle added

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
- Docs-specific review: check against source-of-truth hierarchy and avoid inventing behavior, schema, permissions, lifecycles, or operational commands.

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
- [x] Remaining risks or skipped files for docs are documented
