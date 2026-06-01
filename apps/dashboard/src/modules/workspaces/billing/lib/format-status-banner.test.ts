import { describe, expect, it } from "vitest";
import { pickStatusBanners } from "@/modules/workspaces/billing/lib/format-status-banner";

describe("pickStatusBanners", () => {
  it("renders no banners on a clean Active state", () => {
    expect(
      pickStatusBanners({
        status: "ACTIVE",
        overLimit: false,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: false,
      }),
    ).toEqual([]);
  });

  it("renders past_due banner when status is PAST_DUE", () => {
    expect(
      pickStatusBanners({
        status: "PAST_DUE",
        overLimit: false,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: false,
      }),
    ).toEqual(["past_due"]);
  });

  it("renders over_limit when overLimit=true", () => {
    expect(
      pickStatusBanners({
        status: "ACTIVE",
        overLimit: true,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: false,
      }),
    ).toEqual(["over_limit"]);
  });

  it("renders past_due before over_limit when both apply", () => {
    expect(
      pickStatusBanners({
        status: "PAST_DUE",
        overLimit: true,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: false,
      }),
    ).toEqual(["past_due", "over_limit"]);
  });

  it("renders canceling notice when cancelAtPeriodEnd=true on Active", () => {
    expect(
      pickStatusBanners({
        status: "ACTIVE",
        overLimit: false,
        cancelAtPeriodEnd: true,
        pendingPlanKey: null,
        freeLimitsReaching: false,
      }),
    ).toEqual(["canceling"]);
  });

  it("layers past_due > over_limit > canceling > pending_change", () => {
    expect(
      pickStatusBanners({
        status: "PAST_DUE",
        overLimit: true,
        cancelAtPeriodEnd: true,
        pendingPlanKey: "PRO",
        freeLimitsReaching: false,
      }),
    ).toEqual(["past_due", "over_limit", "canceling", "pending_change"]);
  });

  it("renders pending_change when pendingPlanKey is set", () => {
    expect(
      pickStatusBanners({
        status: "ACTIVE",
        overLimit: false,
        cancelAtPeriodEnd: false,
        pendingPlanKey: "PRO",
        freeLimitsReaching: false,
      }),
    ).toEqual(["pending_change"]);
  });

  it("renders free_limits_reaching only on Free and only when flagged", () => {
    expect(
      pickStatusBanners({
        status: "FREE",
        overLimit: false,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: true,
      }),
    ).toEqual(["free_limits_reaching"]);
  });

  it("does not render free_limits_reaching when over_limit is also set", () => {
    // over_limit signals harder severity; the calm upgrade banner is suppressed
    expect(
      pickStatusBanners({
        status: "FREE",
        overLimit: true,
        cancelAtPeriodEnd: false,
        pendingPlanKey: null,
        freeLimitsReaching: true,
      }),
    ).toEqual(["over_limit"]);
  });
});
