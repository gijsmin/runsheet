import { describe, expect, it } from "vitest";
import { buildUsageLimitRows } from "@/modules/workspaces/billing/lib/usage-limit-rows";

const baseUsage = {
  workspaceId: "workspace-1",
  usagePeriodStart: "2026-05-20T00:00:00.000Z",
  largestEventName: null,
  activeEventsUsed: 3,
  activeEventsLimit: 1,
  largestEventAttendeesUsed: 0,
  attendeesPerEventLimit: 50,
  largestEventGuestlistsUsed: 0,
  guestlistsPerEventLimit: 2,
  largestEventPartnerOrdersUsed: 0,
  partnerOrdersPerEventLimit: 3,
  workspaceUsersUsed: 4,
  workspaceUsersLimit: 1,
};

describe("usage limit rows", () => {
  it("orders over-limit rows before non-over-limit rows", () => {
    expect(buildUsageLimitRows(baseUsage).map((row) => row.key)).toEqual([
      "active_events",
      "workspace_users",
      "largest_event_attendees",
      "largest_event_guestlists",
      "largest_event_partner_orders",
    ]);
  });

  it("marks over-limit rows while preserving zero and unlimited usage", () => {
    const rows = buildUsageLimitRows({
      ...baseUsage,
      activeEventsUsed: 0,
      activeEventsLimit: null,
      workspaceUsersUsed: 1,
      workspaceUsersLimit: 1,
    });

    expect(rows.find((row) => row.key === "workspace_users")).toMatchObject({
      key: "workspace_users",
      used: 1,
      limit: 1,
      overLimit: false,
      flag: "limit_reached",
    });
    expect(rows.find((row) => row.key === "active_events")).toMatchObject({
      key: "active_events",
      used: 0,
      limit: null,
      overLimit: false,
      flag: "none",
    });
    expect(
      rows.find((row) => row.key === "largest_event_partner_orders"),
    ).toMatchObject({
      key: "largest_event_partner_orders",
      limit: 3,
      flag: "none",
    });
  });

  it("keeps the partner-orders helper on that row when requested", () => {
    const partnerOrdersRow = buildUsageLimitRows(baseUsage, {
      showOverLimitOrdersHelper: true,
    }).find((row) => row.key === "largest_event_partner_orders");

    expect(partnerOrdersRow?.helpTextKey).toBe("billing.overLimit.row.orders");
  });
});
