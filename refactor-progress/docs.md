# docs

Area type: docs
Tracked source files: 797

## Validation Commands

- `pnpm ai:check when agent docs/config expectations change`
- `pnpm verify:fast if docs changes imply code examples or commands should still match`

## Source Files

### Utilities

- [ ] designs/items/list-empty
- [ ] designs/roles-permissions/roles-permissions.list
- [ ] designs/templates/auth-mvp.jsx

### Config/build

- [ ] designs/coming-soon/index.html

### Docs

- [ ] ai/AGENTS.md
- [ ] ai/agents/full-spec-implementation-flow.md
- [ ] ai/agents/implementation-flow.md
- [ ] ai/agents/parallel-coordination.md
- [ ] ai/agents/README.md
- [ ] ai/agents/review-flow.md
- [ ] ai/agents/shared-agent-playbook.md
- [ ] ai/agents/spec-generation-flow.md
- [ ] ai/agents/task-generation-flow.md
- [ ] ai/CONVENTIONS.md
- [ ] ai/ENTRYPOINTS.md
- [ ] ai/SPEC_TEMPLATE.md
- [ ] architecture/domains.md
- [ ] architecture/frontend-apps.md
- [ ] architecture/hosting.md
- [ ] architecture/seo-marketing.md
- [ ] designs/billing/README.md
- [ ] designs/design-system.md
- [ ] designs/guestlists/implementation-notes.md
- [ ] designs/items/implementation-notes.md
- [ ] designs/items/validation-map.md
- [ ] designs/workspace.md
- [ ] dev/api-architecture.md
- [ ] dev/async-jobs-and-events.md
- [ ] dev/auth.md
- [ ] dev/dashboard-frontend-refactor-opportunities.md
- [ ] dev/files.md
- [ ] dev/frontend-ui-migration-plan.md
- [ ] dev/operating-manual.md
- [ ] dev/seeding.md
- [ ] dev/storybook-hardening-plan.md
- [ ] dev/ui-extraction-opportunities.md
- [ ] domains/activity.md
- [ ] domains/attendees.md
- [ ] domains/briefing-pages.md
- [ ] domains/check-in.md
- [ ] domains/custom-fields.md
- [ ] domains/events.md
- [ ] domains/files.md
- [ ] domains/guestlists.md
- [ ] domains/items.md
- [ ] domains/orders.md
- [ ] domains/partners.md
- [ ] domains/reports.md
- [ ] domains/templates.md
- [ ] domains/users-roles-and-permissions.md
- [ ] domains/workspaces.md
- [ ] i18n.md
- [ ] product/core-flows.md
- [ ] product/glossary.md
- [ ] product/mvp.md
- [ ] product/vision.md
- [ ] pubsub-migration.md
- [ ] README.md
- [ ] specs/0001-core-foundation.md
- [ ] specs/0002-dashboard-shell-and-workspace-navigation.md
- [ ] specs/0004-files-and-media.md
- [ ] specs/0005-workspace-settings.md
- [ ] specs/0006-workspace-members-and-invitations.md
- [ ] specs/0007-workspace-roles-and-permissions.md
- [ ] specs/0008-workspace-invitation-event-grants.md
- [ ] specs/0009-user-account-and-profile.md
- [ ] specs/0010-transactional-email-infrastructure.md
- [ ] specs/0011-password-reset-and-password-change.md
- [ ] specs/0012-session-management.md
- [ ] specs/0013-workspace-activity-feed.md
- [ ] specs/0014-member-self-leave-and-ownership-transfer.md
- [ ] specs/0015-workspace-deactivation-and-deletion.md
- [ ] specs/0016-workspace-default-preferences.md
- [ ] specs/0017-email-verification.md
- [ ] specs/0018-google-oauth-social-sign-in.md
- [ ] specs/0019-transactional-email-preferences.md
- [ ] specs/0020-billing-and-subscription-mvp.md
- [ ] specs/0021-csrf-hardening.md
- [ ] specs/0022-plan-limits-and-enforcement.md
- [ ] specs/0023-account-email-change.md
- [ ] specs/0024-event-dashboard-shell-and-routing.md
- [ ] specs/0025-event-settings-and-memberships.md
- [ ] specs/0026-guestlists-and-custom-fields.md
- [ ] specs/0027-items.md
- [ ] specs/0028-event-create-and-lifecycle.md
- [ ] specs/0029-attendees-custom-field-values-and-basic-item-assignment.md
- [ ] specs/0030-workspace-partners-and-partner-contacts.md
- [ ] specs/0031-event-templates-foundation.md
- [ ] specs/0032-partner-orders-and-internal-review.md
- [ ] specs/0033-external-order-portal.md
- [ ] storybook-component-checklist.md
- [ ] superpowers/plans/2026-05-25-create-event-design-fidelity.md
- [ ] superpowers/specs/2026-05-12-seeder-workspace-invitations-design.md
- [ ] tasks/0001-core-foundation/01-database-schema-and-migrations.md
- [ ] tasks/0001-core-foundation/02-seed-roles-and-permissions.md
- [ ] tasks/0001-core-foundation/03-repository-layer.md
- [ ] tasks/0001-core-foundation/04-permission-helpers.md
- [ ] tasks/0001-core-foundation/05-graphql-sdl.md
- [ ] tasks/0001-core-foundation/06-workspace-resolvers.md
- [ ] tasks/0001-core-foundation/07-invitation-resolvers.md
- [ ] tasks/0001-core-foundation/08-event-resolvers.md
- [ ] tasks/0001-core-foundation/09-activity-log-integration.md
- [ ] tasks/0001-core-foundation/10-api-tests-and-hardening.md
- [ ] tasks/0001-core-foundation/README.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/01-backend-surface-for-dashboard-shell.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/02-dashboard-app-skeleton-and-router.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/03-shared-visual-primitives-and-data-display.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/04-auth-routes-and-index-redirect.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/05-invitation-acceptance-flow.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/06-workspace-onboarding-and-creation.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/07-authenticated-shell-and-workspace-route-boundary.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/08-events-index-and-placeholder-pages.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/09-i18n-accessibility-and-polish.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/10-tests-and-hardening.md
- [ ] tasks/0002-dashboard-shell-and-workspace-navigation/README.md
- [ ] tasks/0004-files-and-media/00-spec-and-domain-alignment.md
- [ ] tasks/0004-files-and-media/01-storage-and-config.md
- [ ] tasks/0004-files-and-media/02-database-repository-and-migration.md
- [ ] tasks/0004-files-and-media/03-graphql-schema-and-module-scaffold.md
- [ ] tasks/0004-files-and-media/04-upload-flow.md
- [ ] tasks/0004-files-and-media/05-linking-query-and-delete-flow.md
- [ ] tasks/0004-files-and-media/06-dashboard-upload-integration.md
- [ ] tasks/0004-files-and-media/07-tests-docs-and-hardening.md
- [ ] tasks/0004-files-and-media/README.md
- [ ] tasks/0005-workspace-settings/01-settings-layout-and-index-route.md
- [ ] tasks/0005-workspace-settings/02-workspace-settings-graphql-documents-and-hooks.md
- [ ] tasks/0005-workspace-settings/03-workspace-identity-form-ui.md
- [ ] tasks/0005-workspace-settings/04-slug-change-confirmation-and-route-replace.md
- [ ] tasks/0005-workspace-settings/05-workspace-logo-integration.md
- [ ] tasks/0005-workspace-settings/06-time-region-and-danger-zone-placeholders.md
- [ ] tasks/0005-workspace-settings/07-i18n-accessibility-polish.md
- [ ] tasks/0005-workspace-settings/08-dashboard-tests.md
- [ ] tasks/0005-workspace-settings/implementation-handoff.md
- [ ] tasks/0005-workspace-settings/README.md
- [ ] tasks/0006-workspace-members-and-invitations/01-backend-read-fields-sdl.md
- [ ] tasks/0006-workspace-members-and-invitations/02-repository-batch-helpers-and-dataloaders.md
- [ ] tasks/0006-workspace-members-and-invitations/03-dashboard-graphql-documents-and-hooks.md
- [ ] tasks/0006-workspace-members-and-invitations/04-members-list-page.md
- [ ] tasks/0006-workspace-members-and-invitations/05-invite-member-dialog.md
- [ ] tasks/0006-workspace-members-and-invitations/06-member-detail-drawer-details-tab.md
- [ ] tasks/0006-workspace-members-and-invitations/07-event-access-editor.md
- [ ] tasks/0006-workspace-members-and-invitations/08-member-activity-tab.md
- [ ] tasks/0006-workspace-members-and-invitations/09-remove-member-flow.md
- [ ] tasks/0006-workspace-members-and-invitations/10-i18n-accessibility-polish.md
- [ ] tasks/0006-workspace-members-and-invitations/11-backend-tests.md
- [ ] tasks/0006-workspace-members-and-invitations/12-dashboard-tests.md
- [ ] tasks/0006-workspace-members-and-invitations/implementation-handoff.md
- [ ] tasks/0006-workspace-members-and-invitations/README.md
- [ ] tasks/0007-workspace-roles-and-permissions/01-backend-read-fields-sdl.md
- [ ] tasks/0007-workspace-roles-and-permissions/02-repository-batch-helpers-and-dataloaders.md
- [ ] tasks/0007-workspace-roles-and-permissions/03-dashboard-graphql-documents-and-hooks.md
- [ ] tasks/0007-workspace-roles-and-permissions/04-roles-list-and-detail-read-only.md
- [ ] tasks/0007-workspace-roles-and-permissions/05-create-and-duplicate-role.md
- [ ] tasks/0007-workspace-roles-and-permissions/06-custom-role-overview-edit.md
- [ ] tasks/0007-workspace-roles-and-permissions/07-permission-editor.md
- [ ] tasks/0007-workspace-roles-and-permissions/08-assigned-users-tab.md
- [ ] tasks/0007-workspace-roles-and-permissions/09-assign-user-from-role-detail.md
- [ ] tasks/0007-workspace-roles-and-permissions/10-delete-and-restore-role.md
- [ ] tasks/0007-workspace-roles-and-permissions/11-i18n-accessibility-polish.md
- [ ] tasks/0007-workspace-roles-and-permissions/12-backend-tests.md
- [ ] tasks/0007-workspace-roles-and-permissions/13-dashboard-tests.md
- [ ] tasks/0007-workspace-roles-and-permissions/implementation-handoff.md
- [ ] tasks/0007-workspace-roles-and-permissions/README.md
- [ ] tasks/0008-workspace-invitation-event-grants/01-amend-existing-specs.md
- [ ] tasks/0008-workspace-invitation-event-grants/02-backend-validation-and-materialization.md
- [ ] tasks/0008-workspace-invitation-event-grants/03-activity-metadata-extension.md
- [ ] tasks/0008-workspace-invitation-event-grants/04-dashboard-invite-dialog-event-access.md
- [ ] tasks/0008-workspace-invitation-event-grants/05-dashboard-invitation-drawer-stale-classification.md
- [ ] tasks/0008-workspace-invitation-event-grants/06-inline-edit-consistency.md
- [ ] tasks/0008-workspace-invitation-event-grants/07-backend-tests.md
- [ ] tasks/0008-workspace-invitation-event-grants/08-dashboard-tests.md
- [ ] tasks/0008-workspace-invitation-event-grants/README.md
- [ ] tasks/0009-user-account-and-profile/01-backend-update-me-mutation.md
- [ ] tasks/0009-user-account-and-profile/02-dashboard-graphql-documents-and-hooks.md
- [ ] tasks/0009-user-account-and-profile/03-global-account-dialog-mount-and-search-state.md
- [ ] tasks/0009-user-account-and-profile/04-account-dialog-shell-and-tab-routing.md
- [ ] tasks/0009-user-account-and-profile/05-profile-tab-content.md
- [ ] tasks/0009-user-account-and-profile/06-avatar-control.md
- [ ] tasks/0009-user-account-and-profile/07-placeholder-tab-panels.md
- [ ] tasks/0009-user-account-and-profile/08-user-menu-account-link.md
- [ ] tasks/0009-user-account-and-profile/09-i18n-accessibility-polish.md
- [ ] tasks/0009-user-account-and-profile/10-backend-tests.md
- [ ] tasks/0009-user-account-and-profile/11-dashboard-tests.md
- [ ] tasks/0009-user-account-and-profile/README.md
- [ ] tasks/0010-transactional-email-infrastructure/01-config-and-env.md
- [ ] tasks/0010-transactional-email-infrastructure/02-mailer-interface-and-transports.md
- [ ] tasks/0010-transactional-email-infrastructure/03-invitation-email-template.md
- [ ] tasks/0010-transactional-email-infrastructure/04-wire-invitation-mutation.md
- [ ] tasks/0010-transactional-email-infrastructure/05-logging-and-redaction.md
- [ ] tasks/0010-transactional-email-infrastructure/06-backend-tests.md
- [ ] tasks/0010-transactional-email-infrastructure/07-sensitive-token-outbox.md
- [ ] tasks/0010-transactional-email-infrastructure/README.md
- [ ] tasks/0011-password-reset-and-password-change/01-data-model-and-migration.md
- [ ] tasks/0011-password-reset-and-password-change/02-token-helpers-and-config.md
- [ ] tasks/0011-password-reset-and-password-change/03-auth-session-repository-work.md
- [ ] tasks/0011-password-reset-and-password-change/04-graphql-sdl-and-resolvers.md
- [ ] tasks/0011-password-reset-and-password-change/05-email-outbox-integration.md
- [ ] tasks/0011-password-reset-and-password-change/06-rate-limiting.md
- [ ] tasks/0011-password-reset-and-password-change/07-dashboard-graphql-and-hooks.md
- [ ] tasks/0011-password-reset-and-password-change/08-dashboard-routes-and-forms.md
- [ ] tasks/0011-password-reset-and-password-change/09-i18n.md
- [ ] tasks/0011-password-reset-and-password-change/10-tests.md
- [ ] tasks/0011-password-reset-and-password-change/11-docs-rollout-manual-qa.md
- [ ] tasks/0011-password-reset-and-password-change/README.md
- [ ] tasks/0012-session-management/01-graphql-sdl.md
- [ ] tasks/0012-session-management/02-repository-helpers.md
- [ ] tasks/0012-session-management/03-resolvers-and-mapper.md
- [ ] tasks/0012-session-management/04-dashboard-graphql-and-hooks.md
- [ ] tasks/0012-session-management/05-active-sessions-card.md
- [ ] tasks/0012-session-management/06-i18n-and-accessibility.md
- [ ] tasks/0012-session-management/07-backend-tests.md
- [ ] tasks/0012-session-management/08-dashboard-tests.md
- [ ] tasks/0012-session-management/README.md
- [ ] tasks/0013-workspace-activity-feed/01-graphql-sdl-and-input.md
- [ ] tasks/0013-workspace-activity-feed/02-repository-and-query-builder.md
- [ ] tasks/0013-workspace-activity-feed/03-resolver-and-cursor.md
- [ ] tasks/0013-workspace-activity-feed/04-dashboard-graphql-and-hooks.md
- [ ] tasks/0013-workspace-activity-feed/05-shared-activity-helpers-promotion.md
- [ ] tasks/0013-workspace-activity-feed/06-activity-page-and-filters.md
- [ ] tasks/0013-workspace-activity-feed/07-sidebar-nav-entry.md
- [ ] tasks/0013-workspace-activity-feed/08-i18n-and-accessibility.md
- [ ] tasks/0013-workspace-activity-feed/09-backend-tests.md
- [ ] tasks/0013-workspace-activity-feed/10-dashboard-tests.md
- [ ] tasks/0013-workspace-activity-feed/README.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/01-amend-existing-docs.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/02-backend-leave-workspace.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/03-backend-transfer-ownership.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/04-backend-tests.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/05-dashboard-leave-affordance.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/06-dashboard-transfer-affordance.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/07-shell-leave-workspace-menu-item.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/08-i18n-and-accessibility.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/09-dashboard-tests.md
- [ ] tasks/0014-member-self-leave-and-ownership-transfer/README.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/01-amend-existing-docs.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/02-backend-schema-migration.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/03-backend-central-workspace-status-guard.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/04-backend-deactivate-workspace-mutation.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/05-backend-restore-workspace-mutation-and-read.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/06-backend-amend-invitation-leave-transfer.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/07-backend-deactivation-email.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/08-backend-tests.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/09-dashboard-graphql-and-hooks.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/10-dashboard-danger-zone-deactivate.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/11-dashboard-workspace-switcher-closed-section.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/12-dashboard-restore-surface.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/13-i18n-and-accessibility.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/14-dashboard-tests.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/15-manual-qa.md
- [ ] tasks/0015-workspace-deactivation-and-deletion/README.md
- [ ] tasks/0016-workspace-default-preferences/01-amend-existing-docs.md
- [ ] tasks/0016-workspace-default-preferences/02-backend-schema-and-enum.md
- [ ] tasks/0016-workspace-default-preferences/03-validation-package.md
- [ ] tasks/0016-workspace-default-preferences/04-backend-graphql-sdl-and-codegen.md
- [ ] tasks/0016-workspace-default-preferences/05-backend-timezone-validation-helper.md
- [ ] tasks/0016-workspace-default-preferences/06-backend-update-workspace-wiring.md
- [ ] tasks/0016-workspace-default-preferences/07-backend-tests.md
- [ ] tasks/0016-workspace-default-preferences/08-dashboard-graphql-and-hooks.md
- [ ] tasks/0016-workspace-default-preferences/09-dashboard-time-region-section.md
- [ ] tasks/0016-workspace-default-preferences/10-dashboard-formatting-helpers.md
- [ ] tasks/0016-workspace-default-preferences/11-i18n-and-accessibility.md
- [ ] tasks/0016-workspace-default-preferences/12-dashboard-tests.md
- [ ] tasks/0016-workspace-default-preferences/13-manual-qa.md
- [ ] tasks/0016-workspace-default-preferences/README.md
- [ ] tasks/0017-email-verification/00-spec-design-alignment.md
- [ ] tasks/0017-email-verification/01-backend-schema-migration.md
- [ ] tasks/0017-email-verification/02-backend-token-mechanism-and-repo.md
- [ ] tasks/0017-email-verification/03-backend-request-and-verify-mutations.md
- [ ] tasks/0017-email-verification/04-backend-register-auto-send-hook.md
- [ ] tasks/0017-email-verification/05-email-template-url-builder-i18n.md
- [ ] tasks/0017-email-verification/06-dashboard-profile-tab.md
- [ ] tasks/0017-email-verification/07-verification-landing-route.md
- [ ] tasks/0017-email-verification/08-tests-and-manual-qa.md
- [ ] tasks/0017-email-verification/README.md
- [ ] tasks/0018-google-oauth-social-sign-in/00-decisions-and-spec-cleanup.md
- [ ] tasks/0018-google-oauth-social-sign-in/01-prep-account-tab-and-auth-identities-repo.md
- [ ] tasks/0018-google-oauth-social-sign-in/02-oauth-config-env-and-csp.md
- [ ] tasks/0018-google-oauth-social-sign-in/03-oauth-state-and-token-verification.md
- [ ] tasks/0018-google-oauth-social-sign-in/04-google-oauth-start-and-callback-routes.md
- [ ] tasks/0018-google-oauth-social-sign-in/05-auth-identity-linking-helpers.md
- [ ] tasks/0018-google-oauth-social-sign-in/06-graphql-user-google-identity-and-disconnect.md
- [ ] tasks/0018-google-oauth-social-sign-in/07-google-avatar-import.md
- [ ] tasks/0018-google-oauth-social-sign-in/08-dashboard-auth-buttons-and-callback-ui.md
- [ ] tasks/0018-google-oauth-social-sign-in/09-account-dialog-google-tab.md
- [ ] tasks/0018-google-oauth-social-sign-in/10-invitation-acceptance-google-flow.md
- [ ] tasks/0018-google-oauth-social-sign-in/11-tests-observability-and-rollout.md
- [ ] tasks/0018-google-oauth-social-sign-in/README.md
- [ ] tasks/0019-transactional-email-preferences/00-spec-cleanup-and-decision-locking.md
- [ ] tasks/0019-transactional-email-preferences/01-data-model-and-migration.md
- [ ] tasks/0019-transactional-email-preferences/02-server-catalog-and-stable-type-parser.md
- [ ] tasks/0019-transactional-email-preferences/03-repository-and-model-functions.md
- [ ] tasks/0019-transactional-email-preferences/04-graphql-schema-resolvers-codegen.md
- [ ] tasks/0019-transactional-email-preferences/05-enqueue-preference-enforcement.md
- [ ] tasks/0019-transactional-email-preferences/06-unsubscribe-token-and-route.md
- [ ] tasks/0019-transactional-email-preferences/07-i18n.md
- [ ] tasks/0019-transactional-email-preferences/08-email-footer-links.md
- [ ] tasks/0019-transactional-email-preferences/09-dashboard-graphql-documents-and-hooks.md
- [ ] tasks/0019-transactional-email-preferences/10-account-tab-nav-refactor.md
- [ ] tasks/0019-transactional-email-preferences/11-notifications-tab-ui.md
- [ ] tasks/0019-transactional-email-preferences/12-topbar-bell-hide-or-remove.md
- [ ] tasks/0019-transactional-email-preferences/13-backend-tests.md
- [ ] tasks/0019-transactional-email-preferences/14-email-package-tests.md
- [ ] tasks/0019-transactional-email-preferences/15-dashboard-tests.md
- [ ] tasks/0019-transactional-email-preferences/16-manual-qa-checklist.md
- [ ] tasks/0019-transactional-email-preferences/README.md
- [ ] tasks/0020-billing-and-subscription-mvp/01-docs-amendments.md
- [ ] tasks/0020-billing-and-subscription-mvp/02-backend-schema-migration.md
- [ ] tasks/0020-billing-and-subscription-mvp/03-backend-plan-catalog-and-shell.md
- [ ] tasks/0020-billing-and-subscription-mvp/04-backend-permissions-and-graphql-reads.md
- [ ] tasks/0020-billing-and-subscription-mvp/05-backend-stripe-sdk-and-checkout.md
- [ ] tasks/0020-billing-and-subscription-mvp/06-backend-stripe-customer-portal.md
- [ ] tasks/0020-billing-and-subscription-mvp/07-backend-stripe-webhook-route.md
- [ ] tasks/0020-billing-and-subscription-mvp/08-backend-cancel-reactivate.md
- [ ] tasks/0020-billing-and-subscription-mvp/09-backend-billing-emails.md
- [ ] tasks/0020-billing-and-subscription-mvp/10-backend-workspace-lifecycle-wiring.md
- [ ] tasks/0020-billing-and-subscription-mvp/11-backend-csp-stripe-allowlist.md
- [ ] tasks/0020-billing-and-subscription-mvp/12-backend-tests-and-stripe-cli.md
- [ ] tasks/0020-billing-and-subscription-mvp/13-dashboard-graphql-and-hooks.md
- [ ] tasks/0020-billing-and-subscription-mvp/14-dashboard-in-app-upgrade-page.md
- [ ] tasks/0020-billing-and-subscription-mvp/15-dashboard-billing-settings-page.md
- [ ] tasks/0020-billing-and-subscription-mvp/16-dashboard-stripe-redirect-wiring.md
- [ ] tasks/0020-billing-and-subscription-mvp/17-dashboard-i18n-and-accessibility.md
- [ ] tasks/0020-billing-and-subscription-mvp/18-dashboard-tests.md
- [ ] tasks/0020-billing-and-subscription-mvp/19-manual-qa-with-stripe-test-mode.md
- [ ] tasks/0020-billing-and-subscription-mvp/20-dashboard-change-plan-modal.md
- [ ] tasks/0020-billing-and-subscription-mvp/21-dashboard-billing-success-and-pending-webhook.md
- [ ] tasks/0020-billing-and-subscription-mvp/22-backend-change-plan-mutation.md
- [ ] tasks/0020-billing-and-subscription-mvp/23-backend-billing-action-outbox.md
- [ ] tasks/0020-billing-and-subscription-mvp/24-design-qa-checklist.md
- [ ] tasks/0020-billing-and-subscription-mvp/25-backend-billing-summary-snapshot.md
- [ ] tasks/0020-billing-and-subscription-mvp/README.md
- [ ] tasks/0021-csrf-hardening/01-docs-amendments.md
- [ ] tasks/0021-csrf-hardening/02-backend-token-generator-and-cookie-lifecycle.md
- [ ] tasks/0021-csrf-hardening/03-backend-csrf-middleware-and-exempt-list.md
- [ ] tasks/0021-csrf-hardening/04-backend-tests.md
- [ ] tasks/0021-csrf-hardening/05-dashboard-urql-exchange-and-header.md
- [ ] tasks/0021-csrf-hardening/06-dashboard-tests.md
- [ ] tasks/0021-csrf-hardening/07-rollout-and-manual-qa.md
- [ ] tasks/0021-csrf-hardening/README.md
- [ ] tasks/0022-plan-limits-and-enforcement/01-docs-amendments.md
- [ ] tasks/0022-plan-limits-and-enforcement/02-backend-entitlements-service-implementation.md
- [ ] tasks/0022-plan-limits-and-enforcement/03-backend-recompute-over-limit-and-reconciliation.md
- [ ] tasks/0022-plan-limits-and-enforcement/04-backend-mutation-enforcement-members.md
- [ ] tasks/0022-plan-limits-and-enforcement/05-backend-mutation-enforcement-events-stubs.md
- [ ] tasks/0022-plan-limits-and-enforcement/06-backend-downgrade-overrun-helper.md
- [ ] tasks/0022-plan-limits-and-enforcement/07-backend-tests-event-day-reliability.md
- [ ] tasks/0022-plan-limits-and-enforcement/08-dashboard-upgrade-prompts.md
- [ ] tasks/0022-plan-limits-and-enforcement/09-dashboard-downgrade-confirmation-dialog.md
- [ ] tasks/0022-plan-limits-and-enforcement/10-dashboard-i18n-tests-and-manual-qa.md
- [ ] tasks/0022-plan-limits-and-enforcement/README.md
- [ ] tasks/0023-account-email-change/01-docs-amendments.md
- [ ] tasks/0023-account-email-change/02-backend-schema-migration.md
- [ ] tasks/0023-account-email-change/03-backend-token-mechanism.md
- [ ] tasks/0023-account-email-change/04-backend-request-email-change.md
- [ ] tasks/0023-account-email-change/05-backend-confirm-email-change.md
- [ ] tasks/0023-account-email-change/06-backend-cancel-email-change.md
- [ ] tasks/0023-account-email-change/07-backend-email-templates.md
- [ ] tasks/0023-account-email-change/08-backend-tests.md
- [ ] tasks/0023-account-email-change/09-dashboard-ui-i18n-tests-and-qa.md
- [ ] tasks/0023-account-email-change/README.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/01-spec-and-docs-finalization.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/02-event-slug-helper-and-reserved-set.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/03-migration-a-slug-column-and-repo-methods.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/04-create-update-slug-write-path.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/05-backfill-event-slugs.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/06-migration-b-slug-not-null.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/07-event-by-slug-query-and-output-field.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/08-dashboard-event-by-slug-document-and-hook.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/09-route-migration-and-uuid-redirect.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/10-event-shell-layout-and-context.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/11-event-nav-and-placeholder-standard.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/12-dashboard-logic-tests-and-qa.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/13-verification-and-cleanup.md
- [ ] tasks/0024-event-dashboard-shell-and-routing/README.md
- [ ] tasks/0025-event-settings-and-memberships/00-decision-locking-and-spec-alignment.md
- [ ] tasks/0025-event-settings-and-memberships/01-backend-permission-and-membership-hardening.md
- [ ] tasks/0025-event-settings-and-memberships/02-backend-update-event-regression-tests.md
- [ ] tasks/0025-event-settings-and-memberships/03-dashboard-helper-models-and-tests.md
- [ ] tasks/0025-event-settings-and-memberships/04-dashboard-settings-form-description-location.md
- [ ] tasks/0025-event-settings-and-memberships/05-dashboard-event-dates-hook-save-state.md
- [ ] tasks/0025-event-settings-and-memberships/06-dashboard-presentational-event-form-components.md
- [ ] tasks/0025-event-settings-and-memberships/07-dashboard-general-settings-v2-composition.md
- [ ] tasks/0025-event-settings-and-memberships/08-dashboard-memberships-regression-and-access-polish.md
- [ ] tasks/0025-event-settings-and-memberships/09-i18n-codegen-and-cleanup.md
- [ ] tasks/0025-event-settings-and-memberships/10-focused-tests-and-manual-qa.md
- [ ] tasks/0025-event-settings-and-memberships/11-final-verification-and-handoff.md
- [ ] tasks/0025-event-settings-and-memberships/README.md
- [ ] tasks/0026-guestlists-and-custom-fields/01-spec-finalization.md
- [ ] tasks/0026-guestlists-and-custom-fields/02-validation-and-enums.md
- [ ] tasks/0026-guestlists-and-custom-fields/03-schema-and-repositories.md
- [ ] tasks/0026-guestlists-and-custom-fields/04-graphql-sdl-and-codegen.md
- [ ] tasks/0026-guestlists-and-custom-fields/05-resolvers-and-dataloaders.md
- [ ] tasks/0026-guestlists-and-custom-fields/06-permissions-and-activity.md
- [ ] tasks/0026-guestlists-and-custom-fields/07-dashboard-gql-and-hooks.md
- [ ] tasks/0026-guestlists-and-custom-fields/08-dashboard-list-and-drawer.md
- [ ] tasks/0026-guestlists-and-custom-fields/09-dashboard-custom-fields-editor.md
- [ ] tasks/0026-guestlists-and-custom-fields/10-tests-and-manual-qa.md
- [ ] tasks/0026-guestlists-and-custom-fields/11-verification-and-cleanup.md
- [ ] tasks/0026-guestlists-and-custom-fields/README.md
- [ ] tasks/0027-items/01-spec-finalization.md
- [ ] tasks/0027-items/02-validation-and-enums.md
- [ ] tasks/0027-items/03-schema-and-repositories.md
- [ ] tasks/0027-items/04-graphql-sdl-and-codegen.md
- [ ] tasks/0027-items/05-resolvers-and-dataloaders.md
- [ ] tasks/0027-items/06-permissions-and-activity.md
- [ ] tasks/0027-items/07-dashboard-gql-and-hooks.md
- [ ] tasks/0027-items/08-dashboard-list-and-drawer.md
- [ ] tasks/0027-items/09-tests-and-manual-qa.md
- [ ] tasks/0027-items/10-verification-and-cleanup.md
- [ ] tasks/0027-items/README.md
- [ ] tasks/0028-event-create-and-lifecycle/01-spec-finalization.md
- [ ] tasks/0028-event-create-and-lifecycle/02-validation-package.md
- [ ] tasks/0028-event-create-and-lifecycle/03-backend-mutation.md
- [ ] tasks/0028-event-create-and-lifecycle/04-event-activated-activity.md
- [ ] tasks/0028-event-create-and-lifecycle/05-dashboard-gql-and-hook.md
- [ ] tasks/0028-event-create-and-lifecycle/06-page-shell-and-layout.md
- [ ] tasks/0028-event-create-and-lifecycle/07-event-basics-section.md
- [ ] tasks/0028-event-create-and-lifecycle/08-dates-section.md
- [ ] tasks/0028-event-create-and-lifecycle/09-guestlists-section.md
- [ ] tasks/0028-event-create-and-lifecycle/10-items-section.md
- [ ] tasks/0028-event-create-and-lifecycle/11-bottom-action-and-readiness.md
- [ ] tasks/0028-event-create-and-lifecycle/12-mobile-responsive.md
- [ ] tasks/0028-event-create-and-lifecycle/13-lifecycle-actions-in-shell.md
- [ ] tasks/0028-event-create-and-lifecycle/14-copy-from-existing-event.md
- [ ] tasks/0028-event-create-and-lifecycle/15-tests-and-manual-qa.md
- [ ] tasks/0028-event-create-and-lifecycle/16-verification-and-cleanup.md
- [ ] tasks/0028-event-create-and-lifecycle/README.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/01-implementation-readiness-and-scope-decisions.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/02-validation-and-enums.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/03-schema-and-repositories.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/04-permissions-and-activity.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/05-graphql-sdl-and-codegen.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/06-dataloaders-field-resolvers-and-queries.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/06a-attendee-status-group-counts.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/07-attendee-crud-status-and-soft-delete-mutations.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/08-value-note-related-and-assigned-item-mutations.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09-dashboard-gql-and-hooks.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09a-datatable-generic-virtualization.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/09b-datatable-generic-grouping.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/10-attendee-surface-shell-list-and-states.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/11-attendee-create-and-edit-forms.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/12-detail-drawer-routing-details-and-fields-tabs.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/13-items-notes-related-and-activity-tabs.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/14-permission-archived-mobile-and-accessibility.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/15-tests-and-manual-qa.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/16-verification-and-cleanup.md
- [ ] tasks/0029-attendees-custom-field-values-and-basic-item-assignment/README.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/00-implementation-plan.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/01-implementation-readiness-and-scope-decisions.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/02-validation-and-enums.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/03-schema-and-repositories.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/04-permissions-and-activity.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/05-graphql-sdl-and-codegen.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/06-dataloaders-field-resolvers-and-queries.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/07-partner-mutations.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/08-partner-contact-mutations.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/09-dashboard-gql-and-hooks.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/10-partner-surface-shell-list-and-states.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/11-create-and-edit-partner-forms.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/12-detail-drawer-details-and-activity-tabs.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/13-contacts-tab-and-contact-management.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/14-permission-archived-mobile-and-accessibility.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/15-tests-and-manual-qa.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/16-verification-and-cleanup.md
- [ ] tasks/0030-workspace-partners-and-partner-contacts/README.md
- [ ] tasks/status-audit.md

### Assets

- [ ] designs/account/account-dialog.google-account.png
- [ ] designs/account/account-dialog.notifications.png
- [ ] designs/account/account-dialog.password.png
- [ ] designs/account/account-dialog.profile.change-email.png
- [ ] designs/account/account-dialog.profile.dirty.png
- [ ] designs/account/account-dialog.profile.mobile.png
- [ ] designs/account/account-dialog.profile.png
- [ ] designs/account/account-dialog.sessions.png
- [ ] designs/activity/activity-list.error.png
- [ ] designs/activity/activity-list.filter.png
- [ ] designs/activity/activity-list.loading.png
- [ ] designs/activity/activity-list.no-results.png
- [ ] designs/activity/activity-list.png
- [ ] designs/attendees/component-inventory.html
- [ ] designs/attendees/component-inventory.png
- [ ] designs/attendees/components/AssignedItemRow.html
- [ ] designs/attendees/components/AssignedItemRow.png
- [ ] designs/attendees/components/AssignedItemsSection.html
- [ ] designs/attendees/components/AssignedItemsSection.png
- [ ] designs/attendees/components/AttendeeDetailHeader.html
- [ ] designs/attendees/components/AttendeeDetailHeader.png
- [ ] designs/attendees/components/AttendeeGroup.html
- [ ] designs/attendees/components/AttendeeGroup.png
- [ ] designs/attendees/components/AttendeeRow.html
- [ ] designs/attendees/components/AttendeeRow.png
- [ ] designs/attendees/components/AttendeesToolbar.html
- [ ] designs/attendees/components/AttendeesToolbar.png
- [ ] designs/attendees/components/DetailActionBar.html
- [ ] designs/attendees/components/DetailActionBar.png
- [ ] designs/attendees/components/DetailTabs.html
- [ ] designs/attendees/components/DetailTabs.png
- [ ] designs/attendees/components/EmptyState.html
- [ ] designs/attendees/components/EmptyState.png
- [ ] designs/attendees/components/FilterChip.html
- [ ] designs/attendees/components/FilterChip.png
- [ ] designs/attendees/components/IssuedItemRow.html
- [ ] designs/attendees/components/IssuedItemRow.png
- [ ] designs/attendees/components/QuickFields.html
- [ ] designs/attendees/components/QuickFields.png
- [ ] designs/attendees/components/SkeletonState.html
- [ ] designs/attendees/components/SkeletonState.png
- [ ] designs/attendees/components/StatusBadge-StatusIcon.html
- [ ] designs/attendees/components/StatusBadge-StatusIcon.png
- [ ] designs/attendees/design-tokens.html
- [ ] designs/attendees/design-tokens.png
- [ ] designs/attendees/screens/batch-selection.html
- [ ] designs/attendees/screens/batch-selection.png
- [ ] designs/attendees/screens/detail.html
- [ ] designs/attendees/screens/detail.png
- [ ] designs/attendees/screens/empty-search.html
- [ ] designs/attendees/screens/empty-search.png
- [ ] designs/attendees/screens/list.html
- [ ] designs/attendees/screens/list.png
- [ ] designs/attendees/screens/mobile-detail.html
- [ ] designs/attendees/screens/mobile-detail.png
- [ ] designs/attendees/screens/mobile-filters.html
- [ ] designs/attendees/screens/mobile-filters.png
- [ ] designs/attendees/screens/mobile-list.png
- [ ] designs/attendees/screens/tablet-detail.html
- [ ] designs/attendees/screens/tablet-detail.png
- [ ] designs/attendees/screens/tablet-list.html
- [ ] designs/attendees/screens/tablet-list.png
- [ ] designs/attendees/states/empty-loading.html
- [ ] designs/attendees/states/empty-loading.png
- [ ] designs/attendees/states/interaction-states.html
- [ ] designs/attendees/states/interaction-states.png
- [ ] designs/attendees/storybook-notes.html
- [ ] designs/attendees/storybook-notes.png
- [ ] designs/auth/choose-workspace.mobile.png
- [ ] designs/auth/choose-workspace.png
- [ ] designs/auth/create-account.png
- [ ] designs/auth/create-organization.png
- [ ] designs/auth/forgot-password.png
- [ ] designs/auth/forgot-password.sent.png
- [ ] designs/auth/invite.acceptance.png
- [ ] designs/auth/invite.sign-in-to-accept.png
- [ ] designs/auth/invite.unavailable.png
- [ ] designs/auth/login.error.png
- [ ] designs/auth/login.loading.png
- [ ] designs/auth/login.mobile.png
- [ ] designs/auth/login.png
- [ ] designs/auth/reset-password.png
- [ ] designs/auth/reset-password.success.png
- [ ] designs/billing/billing-success.html
- [ ] designs/billing/billing-success.mobile.html
- [ ] designs/billing/billing-success.mobile.png
- [ ] designs/billing/billing-success.pending-webhook.html
- [ ] designs/billing/billing-success.pending-webhook.png
- [ ] designs/billing/billing-success.png
- [ ] designs/billing/change-plan.free-to-pro.html
- [ ] designs/billing/change-plan.free-to-pro.png
- [ ] designs/billing/change-plan.pro-to-enterprise.html
- [ ] designs/billing/change-plan.pro-to-enterprise.png
- [ ] designs/billing/change-plan.pro-to-free.html
- [ ] designs/billing/change-plan.pro-to-free.mobile.html
- [ ] designs/billing/change-plan.pro-to-free.mobile.png
- [ ] designs/billing/change-plan.pro-to-free.png
- [ ] designs/billing/change-plan.pro-to-scale.html
- [ ] designs/billing/change-plan.pro-to-scale.mobile.html
- [ ] designs/billing/change-plan.pro-to-scale.mobile.png
- [ ] designs/billing/change-plan.pro-to-scale.png
- [ ] designs/billing/current-plan.free.limits-reaching.html
- [ ] designs/billing/current-plan.free.limits-reaching.png
- [ ] designs/billing/current-plan.free.mobile.html
- [ ] designs/billing/current-plan.free.mobile.png
- [ ] designs/billing/current-plan.loading.html
- [ ] designs/billing/current-plan.loading.png
- [ ] designs/billing/current-plan.pro-yearly.html
- [ ] designs/billing/current-plan.pro-yearly.mobile.html
- [ ] designs/billing/current-plan.pro-yearly.mobile.png
- [ ] designs/billing/current-plan.pro-yearly.png
- [ ] designs/billing/current-plan.pro.overdue.html
- [ ] designs/billing/current-plan.pro.overdue.png
- [ ] designs/billing/current-plan.pro.overlimit.html
- [ ] designs/billing/current-plan.pro.overlimit.png
- [ ] designs/billing/current-plan.readonly.html
- [ ] designs/billing/current-plan.readonly.png
- [ ] designs/billing/current-plan.scale-yearly.html
- [ ] designs/billing/current-plan.scale-yearly.mobile.html
- [ ] designs/billing/current-plan.scale-yearly.mobile.png
- [ ] designs/billing/current-plan.scale-yearly.png
- [ ] designs/billing/current-plan.stripe-portal-retry-open.html
- [ ] designs/billing/current-plan.stripe-portal-retry-open.png
- [ ] designs/billing/plans-pricing.current-pro-yearly.html
- [ ] designs/billing/plans-pricing.current-pro-yearly.mobile.html
- [ ] designs/billing/plans-pricing.current-pro-yearly.mobile.png
- [ ] designs/billing/plans-pricing.current-pro-yearly.png
- [ ] designs/billing/plans-pricing.html
- [ ] designs/billing/plans-pricing.mobile.html
- [ ] designs/billing/plans-pricing.mobile.png
- [ ] designs/billing/plans-pricing.png
- [ ] designs/coming-soon/404.html
- [ ] designs/coming-soon/404.png
- [ ] designs/coming-soon/index.png
- [ ] designs/create-event/create-event.dates-validation.png
- [ ] designs/create-event/create-event.empty.mobile.png
- [ ] designs/create-event/create-event.empty.png
- [ ] designs/create-event/create-event.filled.mobile.png
- [ ] designs/create-event/create-event.filled.png
- [ ] designs/emails/buttons.html
- [ ] designs/emails/buttons.png
- [ ] designs/emails/callouts.html
- [ ] designs/emails/callouts.png
- [ ] designs/emails/colors.html
- [ ] designs/emails/colors.png
- [ ] designs/emails/divider-footer-callback.html
- [ ] designs/emails/divider-footer-callback.png
- [ ] designs/emails/email-verification.html
- [ ] designs/emails/email-verification.mobile.png
- [ ] designs/emails/email-verification.png
- [ ] designs/emails/forgot-password.html
- [ ] designs/emails/forgot-password.mobile.png
- [ ] designs/emails/forgot-password.png
- [ ] designs/emails/main-card.html
- [ ] designs/emails/main-card.png
- [ ] designs/emails/metadata-mobile.html
- [ ] designs/emails/metadata-mobile.png
- [ ] designs/emails/mobile-rules.html
- [ ] designs/emails/mobile-rules.png
- [ ] designs/emails/password-changed.html
- [ ] designs/emails/password-changed.mobile.png
- [ ] designs/emails/password-changed.png
- [ ] designs/emails/shell-header.html
- [ ] designs/emails/shell-header.png
- [ ] designs/emails/typography.html
- [ ] designs/emails/typography.png
- [ ] designs/emails/workspace-invitation.html
- [ ] designs/emails/workspace-invitation.mobile.png
- [ ] designs/emails/workspace-invitation.png
- [ ] designs/emails/workspace-ready.html
- [ ] designs/emails/workspace-ready.png
- [ ] designs/event-settings-guestlists/archived.png
- [ ] designs/event-settings-guestlists/custom-fields.png
- [ ] designs/event-settings-guestlists/edit-custom-field.png
- [ ] designs/event-settings-guestlists/edit-slug.png
- [ ] designs/event-settings-guestlists/guestlists.html
- [ ] designs/event-settings-guestlists/guestlists.png
- [ ] designs/event-settings-guestlists/limit-reached.png
- [ ] designs/event-settings-guestlists/view-only.png
- [ ] designs/event-settings-items/items.html
- [ ] designs/event-settings-items/items.mobile.png
- [ ] designs/event-settings-items/items.png
- [ ] designs/event-settings-items/items.rules.limits.png
- [ ] designs/event-settings-items/items.rules.limits2.mobile.png
- [ ] designs/event-settings-items/items.rules.limits2.png
- [ ] designs/event-settings-items/items.rules.png
- [ ] designs/event-settings-members/members.add-dialog.png
- [ ] designs/event-settings-members/members.change-dialog.png
- [ ] designs/event-settings-members/members.empty.png
- [ ] designs/event-settings-members/members.loading.png
- [ ] designs/event-settings-members/members.png
- [ ] designs/event-settings-members/members.read-only.png
- [ ] designs/events/event-list.empty.png
- [ ] designs/events/event-list.loading.png
- [ ] designs/events/event-list.no-results.png
- [ ] designs/events/event-list.png
- [ ] designs/items/archived.html
- [ ] designs/items/archived.png
- [ ] designs/items/components.html
- [ ] designs/items/components.png
- [ ] designs/items/components/ItemActionBar.html
- [ ] designs/items/components/ItemActionBar.png
- [ ] designs/items/components/ItemAssignmentRulesSection.html
- [ ] designs/items/components/ItemAssignmentRulesSection.png
- [ ] designs/items/components/ItemAvailabilitySection.html
- [ ] designs/items/components/ItemAvailabilitySection.png
- [ ] designs/items/components/ItemCategoryBadge.html
- [ ] designs/items/components/ItemCategoryBadge.png
- [ ] designs/items/components/ItemColorPicker.html
- [ ] designs/items/components/ItemColorPicker.png
- [ ] designs/items/components/ItemEditorPanel.html
- [ ] designs/items/components/ItemEditorPanel.png
- [ ] designs/items/components/ItemIconPicker.html
- [ ] designs/items/components/ItemIconPicker.png
- [ ] designs/items/components/ItemIconPreview.html
- [ ] designs/items/components/ItemIconPreview.png
- [ ] designs/items/components/ItemLimitsSection.html
- [ ] designs/items/components/ItemLimitsSection.png
- [ ] designs/items/components/ItemMoreActionsMenu.html
- [ ] designs/items/components/ItemMoreActionsMenu.png
- [ ] designs/items/components/ItemRow.html
- [ ] designs/items/components/ItemRow.png
- [ ] designs/items/components/ItemsEmptyState.html
- [ ] designs/items/components/ItemsEmptyState.png
- [ ] designs/items/components/ItemsListHeader.html
- [ ] designs/items/components/ItemsListHeader.png
- [ ] designs/items/components/ItemsListPanel.html
- [ ] designs/items/components/ItemsListPanel.png
- [ ] designs/items/components/ItemsSearchAndTabs.html
- [ ] designs/items/components/ItemsSearchAndTabs.png
- [ ] designs/items/components/ItemsSkeletonState.html
- [ ] designs/items/components/ItemsSkeletonState.png
- [ ] designs/items/components/ItemStatusBadge.html
- [ ] designs/items/components/ItemStatusBadge.png
- [ ] designs/items/components/ItemsWorkspaceLayout.html
- [ ] designs/items/components/ItemsWorkspaceLayout.png
- [ ] designs/items/components/ItemValidationMessage.html
- [ ] designs/items/components/ItemValidationMessage.png
- [ ] designs/items/components/ItemVisibilitySection.html
- [ ] designs/items/components/ItemVisibilitySection.png
- [ ] designs/items/create-wide.html
- [ ] designs/items/create-wide.png
- [ ] designs/items/create.html
- [ ] designs/items/create.png
- [ ] designs/items/design-tokens/capped-editor.html
- [ ] designs/items/design-tokens/capped-editor.png
- [ ] designs/items/design-tokens/items-tokens.html
- [ ] designs/items/design-tokens/items-tokens.png
- [ ] designs/items/detail-mobile.html
- [ ] designs/items/detail-mobile.png
- [ ] designs/items/detail-rules-mobile.html
- [ ] designs/items/detail-rules-mobile.png
- [ ] designs/items/detail-rules.html
- [ ] designs/items/detail-rules.png
- [ ] designs/items/detail-tablet.html
- [ ] designs/items/detail-tablet.png
- [ ] designs/items/detail-unsaved-changes.html
- [ ] designs/items/detail-unsaved-changes.png
- [ ] designs/items/detail.html
- [ ] designs/items/detail.png
- [ ] designs/items/list-empty.png
- [ ] designs/items/list-mobile.html
- [ ] designs/items/list-mobile.png
- [ ] designs/items/list-tablet.html
- [ ] designs/items/list-tablet.png
- [ ] designs/items/list-ultra-wide.html
- [ ] designs/items/list-ultra-wide.png
- [ ] designs/items/list-wide.html
- [ ] designs/items/list-wide.png
- [ ] designs/items/list.html
- [ ] designs/items/list.png
- [ ] designs/items/mobile-actions-sheet.html
- [ ] designs/items/mobile-actions-sheet.png
- [ ] designs/items/states/empty-loading.html
- [ ] designs/items/states/empty-loading.png
- [ ] designs/items/states/interaction-states.html
- [ ] designs/items/states/interaction-states.png
- [ ] designs/items/storybook-notes/layout-contract.html
- [ ] designs/items/storybook-notes/layout-contract.png
- [ ] designs/items/storybook-notes/notes.html
- [ ] designs/items/storybook-notes/notes.png
- [ ] designs/members/members-detail.activity.png
- [ ] designs/members/members-detail.assign.png
- [ ] designs/members/members-detail.owner.png
- [ ] designs/members/members-detail.png
- [ ] designs/members/members-list.png
- [ ] designs/partners/access-limited.html
- [ ] designs/partners/access-limited.png
- [ ] designs/partners/add-contact.html
- [ ] designs/partners/add-contact.png
- [ ] designs/partners/component-gallery.html
- [ ] designs/partners/component-gallery.png
- [ ] designs/partners/create-partner.html
- [ ] designs/partners/create-partner.png
- [ ] designs/partners/edit-contact.html
- [ ] designs/partners/edit-contact.png
- [ ] designs/partners/filtered-empty.html
- [ ] designs/partners/filtered-empty.png
- [ ] designs/partners/interaction-states.html
- [ ] designs/partners/interaction-states.png
- [ ] designs/partners/loading.html
- [ ] designs/partners/loading.png
- [ ] designs/partners/no-partners.html
- [ ] designs/partners/no-partners.png
- [ ] designs/partners/partners-activity.html
- [ ] designs/partners/partners-activity.png
- [ ] designs/partners/partners-contacts.html
- [ ] designs/partners/partners-contacts.png
- [ ] designs/partners/partners-create.html
- [ ] designs/partners/partners-create.png
- [ ] designs/partners/partners-detail.html
- [ ] designs/partners/partners-detail.png
- [ ] designs/partners/partners-edit.html
- [ ] designs/partners/partners-edit.png
- [ ] designs/partners/partners-list.html
- [ ] designs/partners/partners-list.png
- [ ] designs/partners/partners-restore.html
- [ ] designs/partners/partners-restore.png
- [ ] designs/roles-permissions/roles-permissions.custom.assigned-users.png
- [ ] designs/roles-permissions/roles-permissions.custom.detail.png
- [ ] designs/roles-permissions/roles-permissions.custom.permissions.png
- [ ] designs/roles-permissions/roles-permissions.system.detail.png
- [ ] designs/roles-permissions/roles-permissions.system.permissions.png
- [ ] designs/templates/account.html
- [ ] designs/templates/activity.html
- [ ] designs/templates/auth.html
- [ ] designs/templates/create-event.html
- [ ] designs/templates/members.html
- [ ] designs/templates/roles-permissions.html
- [ ] designs/templates/workspace-settings.html
- [ ] designs/workspace/settings.png

## Excluded Files

- None.

## Area Verification

- [ ] Docs checked against canonical sources and code where relevant
- [ ] Terminology and command examples reviewed
- [ ] Outdated instructions removed or flagged
- [ ] No invented product behavior, schema, permissions, or lifecycle added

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

- [ ] Every listed source file is checked
- [ ] Every changed file has been formatted
- [ ] Every changed file has been typechecked through the strongest available command
- [ ] Relevant tests have been run
- [ ] Knip/dead-code findings for this area have been reviewed where applicable
- [ ] No known refactor-introduced failures remain
- [ ] Remaining risks or skipped files for docs are documented
