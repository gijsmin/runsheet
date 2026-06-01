import { describe, expect, it } from "vitest";
import {
  type PlanCardCtaState,
  planCardCtaState,
} from "@/modules/workspaces/billing/lib/plan-card-cta-state";

const ALL_CHANGE_PLAN = ["workspace.billing.change_plan"];
const NO_CHANGE_PLAN = ["workspace.billing.view"];

const expectState = (
  state: PlanCardCtaState,
  partial: Partial<PlanCardCtaState>,
) => {
  expect(state).toMatchObject(partial);
};

describe("planCardCtaState — with change_plan permission", () => {
  it("Free card + current = Free → currentPlan (disabled badge)", () => {
    expectState(
      planCardCtaState({
        card: "FREE",
        current: "FREE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        targetPlan: null,
        showCurrentPlanBadge: true,
        disabled: true,
        ctaLabelKey: null,
      },
    );
  });

  it("Free card + current = Pro → scheduleDowngrade (paid → Free)", () => {
    expectState(
      planCardCtaState({
        card: "FREE",
        current: "PRO",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "scheduleDowngrade",
        targetPlan: "FREE",
        disabled: false,
        ctaLabelKey: "billing.actions.scheduleDowngrade",
      },
    );
  });

  it("Free card + current = Scale → scheduleDowngrade (paid → Free)", () => {
    expectState(
      planCardCtaState({
        card: "FREE",
        current: "SCALE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "scheduleDowngrade",
        targetPlan: "FREE",
        disabled: false,
        ctaLabelKey: "billing.actions.scheduleDowngrade",
      },
    );
  });

  it("Free card + current = Enterprise → currentPlan (rare; treat as not applicable)", () => {
    expectState(
      planCardCtaState({
        card: "FREE",
        current: "ENTERPRISE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        targetPlan: null,
        showCurrentPlanBadge: false,
        disabled: true,
        ctaLabelKey: null,
      },
    );
  });

  it("Pro card + current = Free → upgradePaid (Upgrade to Pro)", () => {
    expectState(
      planCardCtaState({
        card: "PRO",
        current: "FREE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "upgradePaid",
        targetPlan: "PRO",
        disabled: false,
        ctaLabelKey: "billing.actions.upgradeToPro",
      },
    );
  });

  it("Pro card + current = Pro → currentPlan", () => {
    expectState(
      planCardCtaState({
        card: "PRO",
        current: "PRO",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        showCurrentPlanBadge: true,
        disabled: true,
        ctaLabelKey: null,
      },
    );
  });

  it("Pro card + current = Scale → downgradePaid (Confirm downgrade)", () => {
    expectState(
      planCardCtaState({
        card: "PRO",
        current: "SCALE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "downgradePaid",
        targetPlan: "PRO",
        disabled: false,
        ctaLabelKey: "billing.actions.confirmDowngrade",
      },
    );
  });

  it("Scale card + current = Free → upgradePaid (Upgrade to Scale)", () => {
    expectState(
      planCardCtaState({
        card: "SCALE",
        current: "FREE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "upgradePaid",
        targetPlan: "SCALE",
        disabled: false,
        ctaLabelKey: "billing.actions.upgradeToScale",
      },
    );
  });

  it("Scale card + current = Pro → upgradePaid (Confirm upgrade — paid to paid)", () => {
    expectState(
      planCardCtaState({
        card: "SCALE",
        current: "PRO",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "upgradePaid",
        targetPlan: "SCALE",
        disabled: false,
        ctaLabelKey: "billing.actions.confirmUpgrade",
      },
    );
  });

  it("Scale card + current = Scale → currentPlan", () => {
    expectState(
      planCardCtaState({
        card: "SCALE",
        current: "SCALE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        showCurrentPlanBadge: true,
        disabled: true,
      },
    );
  });

  it("Enterprise contact block + any non-Enterprise current → contact", () => {
    for (const current of ["FREE", "PRO", "SCALE"] as const) {
      expectState(
        planCardCtaState({
          card: "ENTERPRISE",
          current,
          permissions: ALL_CHANGE_PLAN,
        }),
        {
          kind: "contact",
          targetPlan: null,
          disabled: false,
          ctaLabelKey: "billing.actions.contactUs",
        },
      );
    }
  });

  it("Enterprise contact block + current = Enterprise → currentPlan", () => {
    expectState(
      planCardCtaState({
        card: "ENTERPRISE",
        current: "ENTERPRISE",
        permissions: ALL_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        showCurrentPlanBadge: true,
        disabled: true,
        ctaLabelKey: null,
      },
    );
  });
});

describe("planCardCtaState — without change_plan permission", () => {
  it("disables every active CTA with billing.readonly.helper", () => {
    const cards = ["FREE", "PRO", "SCALE", "ENTERPRISE"] as const;
    const currents = ["FREE", "PRO", "SCALE", "ENTERPRISE"] as const;
    for (const card of cards) {
      for (const current of currents) {
        if (card === current) continue; // currentPlan is always disabled, no extra check needed
        const state = planCardCtaState({
          card,
          current,
          permissions: NO_CHANGE_PLAN,
        });
        if (state.kind === "currentPlan") continue;
        expect(state.disabled).toBe(true);
        expect(state.disabledReasonKey).toBe("billing.readonly.helper");
      }
    }
  });

  it("still flags the current-plan card as currentPlan (no CTA there anyway)", () => {
    expectState(
      planCardCtaState({
        card: "PRO",
        current: "PRO",
        permissions: NO_CHANGE_PLAN,
      }),
      {
        kind: "currentPlan",
        disabled: true,
      },
    );
  });
});
