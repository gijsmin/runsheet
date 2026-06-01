import { TEMPLATE_KEYS } from "@runsheet/email/registry";
import { describe, expect, it } from "vitest";
import {
  EMAIL_PREFERENCE_CATALOG,
  getEmailPreferenceByTemplateKey,
} from "./catalog";
import { parseStableEmailType } from "./email-type";

describe("email preference catalog", () => {
  it("classifies active registered system template families", () => {
    expect(
      getEmailPreferenceByTemplateKey("system.workspace_invitation.v1"),
    ).toMatchObject({
      emailType: "system.workspace_invitation",
      mandatory: true,
    });
    expect(
      getEmailPreferenceByTemplateKey("system.workspace_deactivated.v1"),
    ).toMatchObject({
      emailType: "system.workspace_deactivated",
      mandatory: false,
    });
  });

  it("has a catalog entry for every registered system template family", () => {
    const missing = TEMPLATE_KEYS.filter((templateKey) =>
      templateKey.startsWith("system."),
    )
      .map(parseStableEmailType)
      .filter(
        (emailType) =>
          !EMAIL_PREFERENCE_CATALOG.some(
            (entry) => entry.emailType === emailType,
          ),
      );

    expect(missing).toEqual([]);
  });

  it("classifies Google identity security emails as mandatory", () => {
    expect(
      getEmailPreferenceByTemplateKey("system.google_identity_linked.v1"),
    ).toMatchObject({
      emailType: "system.google_identity_linked",
      category: "SECURITY",
      mandatory: true,
    });
    expect(
      getEmailPreferenceByTemplateKey("system.google_identity_unlinked.v1"),
    ).toMatchObject({
      emailType: "system.google_identity_unlinked",
      category: "SECURITY",
      mandatory: true,
    });
  });

  it("classifies billing lifecycle emails with payment failure mandatory", () => {
    expect(
      getEmailPreferenceByTemplateKey("system.billing.payment_failed.v1"),
    ).toMatchObject({
      emailType: "system.billing.payment_failed",
      category: "BILLING",
      mandatory: true,
    });
    expect(
      getEmailPreferenceByTemplateKey("system.billing.payment_succeeded.v1"),
    ).toMatchObject({
      emailType: "system.billing.payment_succeeded",
      category: "BILLING",
      mandatory: false,
    });
    expect(
      getEmailPreferenceByTemplateKey("system.billing.subscription_started.v1"),
    ).toMatchObject({
      emailType: "system.billing.subscription_started",
      category: "BILLING",
      mandatory: false,
    });
    expect(
      getEmailPreferenceByTemplateKey(
        "system.billing.subscription_canceled.v1",
      ),
    ).toMatchObject({
      emailType: "system.billing.subscription_canceled",
      category: "BILLING",
      mandatory: false,
    });
    expect(
      getEmailPreferenceByTemplateKey(
        "system.billing.subscription_reactivated.v1",
      ),
    ).toMatchObject({
      emailType: "system.billing.subscription_reactivated",
      category: "BILLING",
      mandatory: false,
    });
    expect(
      getEmailPreferenceByTemplateKey("system.billing.trial_ending.v1"),
    ).toMatchObject({
      emailType: "system.billing.trial_ending",
      category: "BILLING",
      mandatory: false,
    });
  });
});
