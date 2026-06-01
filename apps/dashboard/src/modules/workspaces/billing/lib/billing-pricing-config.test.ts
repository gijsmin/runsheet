import { translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import {
  BILLING_COMPARISON_SECTIONS,
  ENTERPRISE_CONTACT_COPY,
  PLAN_CARD_COPY,
  PLAN_NAME_KEYS,
} from "@/modules/workspaces/billing/lib/billing-pricing-config";

describe("billing pricing config", () => {
  it("routes all configured pricing copy through translation keys", () => {
    const comparisonKeys = BILLING_COMPARISON_SECTIONS.flatMap((section) => [
      section.titleKey,
      ...section.rows.flatMap((row) => [
        row.labelKey,
        row.freeKey,
        row.proKey,
        row.scaleKey,
        row.enterpriseKey,
      ]),
    ]);
    const planCardKeys = Object.values(PLAN_CARD_COPY).flatMap((plan) => [
      plan.descriptionKey,
      ...plan.bulletKeys,
    ]);
    const enterpriseKeys = [
      ENTERPRISE_CONTACT_COPY.titleKey,
      ENTERPRISE_CONTACT_COPY.bodyKey,
      ENTERPRISE_CONTACT_COPY.metaKey,
      ENTERPRISE_CONTACT_COPY.replyKey,
      ...ENTERPRISE_CONTACT_COPY.bulletKeys,
    ];

    const planNameKeys = Object.values(PLAN_NAME_KEYS);

    for (const key of [
      ...planNameKeys,
      ...comparisonKeys,
      ...planCardKeys,
      ...enterpriseKeys,
    ]) {
      expect(translate(key)).not.toBe(key);
    }
  });

  it("renders exactly three comparison sections: Limits, Branding, Support", () => {
    const sectionTitles = BILLING_COMPARISON_SECTIONS.map((section) =>
      translate(section.titleKey),
    );

    expect(sectionTitles).toEqual(["Limits", "Branding", "Support"]);
  });

  it("places all five limit rows inside the Limits section in canonical order", () => {
    const limits = BILLING_COMPARISON_SECTIONS[0];

    expect(limits).toBeDefined();
    expect(translate(limits!.titleKey)).toBe("Limits");
    expect(limits!.rows.map((row) => translate(row.labelKey))).toEqual([
      "Active events",
      "Attendees per event",
      "Workspace users",
      "Guestlists per event",
      "Partner orders per event",
    ]);
  });

  it("keeps the public comparison curated to the approved MVP rows", () => {
    const labels = BILLING_COMPARISON_SECTIONS.flatMap((section) =>
      section.rows.map((row) => translate(row.labelKey)),
    );

    expect(labels).toEqual([
      "Active events",
      "Attendees per event",
      "Workspace users",
      "Guestlists per event",
      "Partner orders per event",
      "Runsheet branding on attendee pages",
      "Custom event branding",
      "Support level",
    ]);
    expect(labels).not.toContain("SSO");
    expect(labels).not.toContain("Custom SLA");
    expect(labels).not.toContain("Order workflows per event");
    expect(labels).not.toContain("Submitted orders per event");
  });

  it("uses the locked order limits in the public comparison", () => {
    const rows = BILLING_COMPARISON_SECTIONS.flatMap((section) => section.rows);
    const partnerOrders = rows.find(
      (row) => translate(row.labelKey) === "Partner orders per event",
    );

    expect(partnerOrders).toBeDefined();
    expect(translate(partnerOrders!.freeKey)).toBe("3");
    expect(translate(partnerOrders!.proKey)).toBe("25");
    expect(translate(partnerOrders!.scaleKey)).toBe("Unlimited");
  });

  it("uses the locked Pro limits in the public comparison", () => {
    const rows = BILLING_COMPARISON_SECTIONS.flatMap((section) => section.rows);
    const activeEvents = rows.find(
      (row) => translate(row.labelKey) === "Active events",
    );
    const workspaceUsers = rows.find(
      (row) => translate(row.labelKey) === "Workspace users",
    );

    expect(activeEvents).toBeDefined();
    expect(workspaceUsers).toBeDefined();
    expect(translate(activeEvents!.proKey)).toBe("5");
    expect(translate(workspaceUsers!.proKey)).toBe("10");
  });

  it("keeps plan card bullets practical and MVP-safe", () => {
    expect(translate(PLAN_CARD_COPY.FREE.descriptionKey)).toBe(
      "For a small test event.",
    );
    expect(translate(PLAN_CARD_COPY.PRO.descriptionKey)).toBe(
      "For active event teams.",
    );
    expect(translate(PLAN_CARD_COPY.SCALE.descriptionKey)).toBe(
      "For larger event teams.",
    );

    expect(PLAN_CARD_COPY.FREE.bulletKeys.map((key) => translate(key))).toEqual(
      [
        "1 active event",
        "Up to 50 attendees per event",
        "3 partner orders per event",
        "Runsheet branding required",
        "Help center support",
      ],
    );
    expect(PLAN_CARD_COPY.PRO.bulletKeys.map((key) => translate(key))).toEqual([
      "5 active events",
      "Up to 750 attendees per event",
      "25 partner orders per event",
      "10 workspace users",
      "Custom event branding",
    ]);
    expect(
      PLAN_CARD_COPY.SCALE.bulletKeys.map((key) => translate(key)),
    ).toEqual([
      "Unlimited active events",
      "Up to 5,000 attendees per event",
      "Unlimited partner orders",
      "Unlimited workspace users",
      "Priority support",
    ]);

    const bullets = Object.values(PLAN_CARD_COPY).flatMap((plan) =>
      plan.bulletKeys.map((key) => translate(key)),
    );
    expect(bullets).not.toContain("Basic check-in");
    expect(bullets).not.toContain("QR codes");
    expect(bullets).not.toContain("CSV import/export");
    expect(bullets).not.toContain("Order workflows per event");
    expect(bullets.join(" ")).not.toContain("submitted orders");
  });

  it("keeps the Enterprise contact copy limited to current billing promises", () => {
    expect(translate(ENTERPRISE_CONTACT_COPY.titleKey)).toBe(
      "Custom limits for larger workspaces",
    );
    expect(
      ENTERPRISE_CONTACT_COPY.bulletKeys.map((key) => translate(key)),
    ).toEqual([
      "Everything in Scale",
      "Custom attendee limits",
      "Custom active event limits",
      "Custom partner order limits",
      "Custom workspace user limits",
      "Quoted and managed by our team",
    ]);

    const enterpriseText = [
      ENTERPRISE_CONTACT_COPY.titleKey,
      ENTERPRISE_CONTACT_COPY.bodyKey,
      ...ENTERPRISE_CONTACT_COPY.bulletKeys,
    ]
      .map((key) => translate(key))
      .join(" ");
    expect(enterpriseText).not.toContain("SSO");
    expect(enterpriseText).not.toContain("custom domain");
    expect(enterpriseText).not.toContain("RFID");
    expect(enterpriseText).not.toContain("hardware");
    expect(enterpriseText).not.toContain("SLA");
    expect(enterpriseText).not.toContain("audit");
    expect(enterpriseText).not.toContain("portal");
  });
});
