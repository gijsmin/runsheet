import { describe, expect, it } from "vitest";
import {
  resolveEmailPreferenceCopyKeys,
  UNKNOWN_EMAIL_PREFERENCE_COPY,
} from "./email-preference-copy";

// Mirror of the API email catalog's configurable families
// (apps/api/src/modules/email/preferences/catalog.ts). Kept in sync manually
// until catalog-driven GraphQL copy removes the duplication.
const ALL_EMAIL_TYPES = [
  "system.workspace_invitation",
  "system.workspace_ready",
  "system.workspace_deactivated",
  "system.forgot_password",
  "system.password_changed",
  "system.email_verification",
  "system.email_change_requested",
  "system.email_change_confirmed",
  "system.google_identity_linked",
  "system.google_identity_unlinked",
  "system.billing.subscription_started",
  "system.billing.payment_succeeded",
  "system.billing.payment_failed",
  "system.billing.subscription_canceled",
  "system.billing.subscription_reactivated",
  "system.billing.trial_ending",
];

describe("resolveEmailPreferenceCopyKeys", () => {
  it("maps every catalog email type to localized copy (no raw-type fallback)", () => {
    for (const emailType of ALL_EMAIL_TYPES) {
      const keys = resolveEmailPreferenceCopyKeys(emailType);
      expect(keys).not.toBe(UNKNOWN_EMAIL_PREFERENCE_COPY);
      expect(keys.label).not.toBe(UNKNOWN_EMAIL_PREFERENCE_COPY.label);
      expect(keys.label).not.toContain("unknown");
    }
  });

  it("covers the billing and email-change families that previously fell back to raw type strings", () => {
    const previouslyUnmapped = ALL_EMAIL_TYPES.filter(
      (emailType) =>
        emailType.startsWith("system.billing.") ||
        emailType.startsWith("system.email_change_"),
    );
    expect(previouslyUnmapped).toHaveLength(8);
    for (const emailType of previouslyUnmapped) {
      expect(resolveEmailPreferenceCopyKeys(emailType)).not.toBe(
        UNKNOWN_EMAIL_PREFERENCE_COPY,
      );
    }
  });

  it("falls back to the generic copy for an unknown type", () => {
    expect(resolveEmailPreferenceCopyKeys("system.unknown.bogus")).toBe(
      UNKNOWN_EMAIL_PREFERENCE_COPY,
    );
  });
});
