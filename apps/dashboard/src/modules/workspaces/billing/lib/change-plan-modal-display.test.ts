import { describe, expect, it } from "vitest";
import type { PlanCatalogEntry } from "@/modules/workspaces/billing/api/use-plan-catalog";
import {
  flowNoteKey,
  intervalLabel,
  limitText,
  orderedChangePlanPlans,
  planPriceParts,
  planSummary,
} from "@/modules/workspaces/billing/lib/change-plan-modal-display";
import { resolveChangePlanModalTarget } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

const tIdentity = ((key: string, args?: Record<string, unknown>) =>
  args ? `${key}:${JSON.stringify(args)}` : key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

const tUpper = ((key: string) => key.toUpperCase()) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

describe("intervalLabel", () => {
  it("returns null when no interval is provided", () => {
    expect(intervalLabel(null, tIdentity)).toBeNull();
  });

  it("returns the lowercased yearly label for YEARLY", () => {
    expect(intervalLabel("YEARLY", tUpper)).toBe("billing.interval.yearly");
  });

  it("returns the lowercased monthly label for MONTHLY", () => {
    expect(intervalLabel("MONTHLY", tUpper)).toBe("billing.interval.monthly");
  });
});

describe("flowNoteKey", () => {
  const target = (
    current: "FREE" | "PRO" | "SCALE",
    to: "FREE" | "PRO" | "SCALE",
  ) => resolveChangePlanModalTarget({ current, target: to });

  it("returns null when no target config is provided", () => {
    expect(flowNoteKey(null)).toBeNull();
  });

  it("returns the checkout note for free→paid upgrades", () => {
    expect(flowNoteKey(target("FREE", "PRO"))).toBe(
      "billing.modal.changePlan.checkoutNote",
    );
    expect(flowNoteKey(target("FREE", "SCALE"))).toBe(
      "billing.modal.changePlan.checkoutNote",
    );
  });

  it("returns the plan-change note for paid↔paid swaps", () => {
    expect(flowNoteKey(target("PRO", "SCALE"))).toBe(
      "billing.modal.changePlan.planChangeNote",
    );
    expect(flowNoteKey(target("SCALE", "PRO"))).toBe(
      "billing.modal.changePlan.planChangeNote",
    );
  });

  it("returns the downgrade note for paid→free", () => {
    expect(flowNoteKey(target("PRO", "FREE"))).toBe(
      "billing.modal.changePlan.downgradeNote",
    );
  });

  it("returns null for an invalid path", () => {
    expect(flowNoteKey(target("PRO", "PRO"))).toBeNull();
  });
});

describe("orderedChangePlanPlans", () => {
  const plan = (key: string) => ({ key }) as unknown as PlanCatalogEntry;

  it("orders plans by the canonical option key order", () => {
    const ordered = orderedChangePlanPlans([
      plan("SCALE"),
      plan("FREE"),
      plan("PRO"),
    ]);
    expect(ordered.map((p) => p.key)).toEqual(["FREE", "PRO", "SCALE"]);
  });

  it("drops plans not in the canonical order", () => {
    const ordered = orderedChangePlanPlans([
      plan("PRO"),
      plan("ENTERPRISE"),
      plan("FREE"),
    ]);
    expect(ordered.map((p) => p.key)).toEqual(["FREE", "PRO"]);
  });
});

describe("planPriceParts", () => {
  const plan = {
    key: "PRO",
    monthlyPriceCents: 1900,
    yearlyMonthlyPriceCents: 1500,
    currency: "USD",
  } as unknown as PlanCatalogEntry;

  it("uses the monthly price for MONTHLY interval", () => {
    const { label, subline } = planPriceParts(plan, "MONTHLY", tIdentity);
    expect(label).toContain("19");
    expect(subline).toContain("billing.interval.perMonth");
    expect(subline).toContain("billing.interval.monthly");
  });

  it("uses the yearly-monthly price for YEARLY interval", () => {
    const { label, subline } = planPriceParts(plan, "YEARLY", tIdentity);
    expect(label).toContain("15");
    expect(subline).toContain("billing.interval.yearly");
  });
});

describe("limitText", () => {
  it("returns the compact unlimited label when compact and limit is unlimited", () => {
    expect(limitText(null, tIdentity, true)).toBe("Unlim");
  });

  it("returns the full unlimited label when not compact and limit is unlimited", () => {
    expect(limitText(null, tIdentity, false)).toBe(
      "billing.limits.unlimitedLabel",
    );
  });

  it("returns the formatted value when a finite limit is set", () => {
    expect(limitText(100, tIdentity, false)).toBe("100");
    expect(limitText(1000, tIdentity, true)).toBe("1,000");
  });
});

describe("planSummary", () => {
  const plan = {
    key: "PRO",
    limits: {
      attendeesPerEvent: 500,
      activeEvents: 5,
      workspaceUsers: null,
    },
  } as unknown as PlanCatalogEntry;

  it("uses the desktop summary key when not compact", () => {
    expect(planSummary(plan, tIdentity, false)).toContain(
      "billing.modal.changePlan.limitSummary",
    );
  });

  it("uses the mobile summary key when compact", () => {
    expect(planSummary(plan, tIdentity, true)).toContain(
      "billing.modal.changePlan.limitSummaryMobile",
    );
  });

  it("interpolates limit values from the plan", () => {
    const summary = planSummary(plan, tIdentity, false);
    expect(summary).toContain('"attendees":"500"');
    expect(summary).toContain('"activeEvents":"5"');
    expect(summary).toContain(
      '"workspaceUsers":"billing.limits.unlimitedLabel"',
    );
  });
});
