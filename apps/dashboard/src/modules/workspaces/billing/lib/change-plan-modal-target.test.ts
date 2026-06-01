import { describe, expect, it } from "vitest";
import { resolveChangePlanModalTarget } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

describe("resolveChangePlanModalTarget", () => {
  it("Free → Pro: startCheckout, upgrade direction, interval toggle", () => {
    expect(
      resolveChangePlanModalTarget({ current: "FREE", target: "PRO" }),
    ).toEqual({
      path: "FREE_TO_PRO",
      mutation: "startCheckout",
      direction: "upgrade",
      ctaKey: "billing.actions.continueToCheckout",
      headerKey: "billing.modal.title.upgrade",
      showIntervalToggle: true,
      showDowngradeWarning: false,
    });
  });

  it("Free → Scale: startCheckout, upgrade direction, interval toggle", () => {
    expect(
      resolveChangePlanModalTarget({ current: "FREE", target: "SCALE" }),
    ).toEqual({
      path: "FREE_TO_SCALE",
      mutation: "startCheckout",
      direction: "upgrade",
      ctaKey: "billing.actions.continueToCheckout",
      headerKey: "billing.modal.title.upgrade",
      showIntervalToggle: true,
      showDowngradeWarning: false,
    });
  });

  it("Pro → Scale: changePlan, upgrade direction, interval toggle, no warning", () => {
    expect(
      resolveChangePlanModalTarget({ current: "PRO", target: "SCALE" }),
    ).toEqual({
      path: "PRO_TO_SCALE",
      mutation: "changePlan",
      direction: "upgrade",
      ctaKey: "billing.actions.confirmUpgrade",
      headerKey: "billing.modal.title.upgrade",
      showIntervalToggle: true,
      showDowngradeWarning: false,
    });
  });

  it("Scale → Pro: changePlan, downgrade direction, interval toggle, warning enabled", () => {
    expect(
      resolveChangePlanModalTarget({ current: "SCALE", target: "PRO" }),
    ).toEqual({
      path: "SCALE_TO_PRO",
      mutation: "changePlan",
      direction: "downgrade",
      ctaKey: "billing.actions.confirmDowngrade",
      headerKey: "billing.modal.title.downgrade",
      showIntervalToggle: true,
      showDowngradeWarning: true,
    });
  });

  it("Pro → Free: cancel, downgrade direction, no toggle, warning enabled", () => {
    expect(
      resolveChangePlanModalTarget({ current: "PRO", target: "FREE" }),
    ).toEqual({
      path: "PAID_TO_FREE",
      mutation: "cancel",
      direction: "downgrade",
      ctaKey: "billing.actions.scheduleDowngrade",
      headerKey: "billing.modal.title.downgrade",
      showIntervalToggle: false,
      showDowngradeWarning: true,
    });
  });

  it("Scale → Free: cancel, downgrade direction, no toggle, warning enabled", () => {
    expect(
      resolveChangePlanModalTarget({ current: "SCALE", target: "FREE" }),
    ).toEqual({
      path: "PAID_TO_FREE",
      mutation: "cancel",
      direction: "downgrade",
      ctaKey: "billing.actions.scheduleDowngrade",
      headerKey: "billing.modal.title.downgrade",
      showIntervalToggle: false,
      showDowngradeWarning: true,
    });
  });

  it("any Enterprise target resolves to INVALID (Enterprise is contact-only and not a selectable change-plan target)", () => {
    for (const current of ["FREE", "PRO", "SCALE", "ENTERPRISE"] as const) {
      expect(
        resolveChangePlanModalTarget({ current, target: "ENTERPRISE" }),
      ).toMatchObject({
        path: "INVALID",
        mutation: null,
        showIntervalToggle: false,
        showDowngradeWarning: false,
      });
    }
  });

  it("same-plan target is INVALID (the change-plan modal should never open for current = target)", () => {
    expect(
      resolveChangePlanModalTarget({ current: "PRO", target: "PRO" }).path,
    ).toBe("INVALID");
    expect(
      resolveChangePlanModalTarget({ current: "FREE", target: "FREE" }).path,
    ).toBe("INVALID");
  });
});
