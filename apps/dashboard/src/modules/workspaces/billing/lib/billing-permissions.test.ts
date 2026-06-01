import { describe, expect, it } from "vitest";
import {
  classifyBillingActionRow,
  isReadOnlyBillingViewer,
} from "@/modules/workspaces/billing/lib/billing-permissions";

const owner = [
  "workspace.billing.view",
  "workspace.billing.view_invoices",
  "workspace.billing.change_plan",
  "workspace.billing.open_portal",
  "workspace.billing.manage",
];

const admin = ["workspace.billing.view", "workspace.billing.view_invoices"];

describe("isReadOnlyBillingViewer", () => {
  it("classifies Admin as the canonical read-only viewer", () => {
    expect(isReadOnlyBillingViewer(admin)).toBe(true);
  });

  it("does not classify Owner as read-only", () => {
    expect(isReadOnlyBillingViewer(owner)).toBe(false);
  });

  it("classifies a viewer who lacks both .view and management permissions as not a viewer at all", () => {
    expect(isReadOnlyBillingViewer([])).toBe(false);
  });

  it("treats view + view_invoices but no management permissions as read-only", () => {
    expect(
      isReadOnlyBillingViewer([
        "workspace.billing.view",
        "workspace.billing.view_invoices",
      ]),
    ).toBe(true);
  });

  it("treats view-only (no view_invoices, no management) as read-only", () => {
    expect(isReadOnlyBillingViewer(["workspace.billing.view"])).toBe(true);
  });
});

describe("classifyBillingActionRow", () => {
  it("enables every action for an Owner", () => {
    const result = classifyBillingActionRow(owner);
    expect(result.changePlan.enabled).toBe(true);
    expect(result.manageBilling.enabled).toBe(true);
    expect(result.updatePaymentMethod.enabled).toBe(true);
    expect(result.scheduleDowngrade.enabled).toBe(true);
    expect(result.reactivate.enabled).toBe(true);
  });

  it("disables every billing action for Admin (read-only)", () => {
    const result = classifyBillingActionRow(admin);
    expect(result.changePlan).toEqual({
      enabled: false,
      disabledReasonKey: "billing.readonly.helper",
    });
    expect(result.manageBilling).toEqual({
      enabled: false,
      disabledReasonKey: "billing.readonly.helper",
    });
    expect(result.updatePaymentMethod).toEqual({
      enabled: false,
      disabledReasonKey: "billing.readonly.helper",
    });
    expect(result.scheduleDowngrade).toEqual({
      enabled: false,
      disabledReasonKey: "billing.readonly.helper",
    });
    expect(result.reactivate).toEqual({
      enabled: false,
      disabledReasonKey: "billing.readonly.helper",
    });
  });

  it("disables actions that require a permission the viewer lacks", () => {
    const result = classifyBillingActionRow([
      "workspace.billing.view",
      "workspace.billing.view_invoices",
      "workspace.billing.change_plan",
      // no open_portal, no manage
    ]);
    expect(result.changePlan.enabled).toBe(true);
    expect(result.scheduleDowngrade.enabled).toBe(true);
    expect(result.reactivate.enabled).toBe(true);
    expect(result.manageBilling.enabled).toBe(false);
    expect(result.updatePaymentMethod.enabled).toBe(false);
  });
});
