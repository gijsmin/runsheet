import { describe, expect, it } from "vitest";
import { formatActivityRow } from "@/modules/workspaces/activity/lib/activity-format";
import type { ActivityRowForDisplay } from "@/modules/workspaces/activity/lib/activity-model";

const row = (
  type: string,
  metadata: Record<string, unknown>,
): ActivityRowForDisplay => ({
  type,
  metadata,
  createdAt: "2026-06-21T10:00:00.000Z",
});

describe("assigned-item activity formatting", () => {
  it("renders an approve-intent create as a quantity-prefixed assignment", () => {
    const formatted = formatActivityRow(
      row("assigned_item.created", {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "approved",
        quantity: 2,
      }),
    );
    expect(formatted.summary).toBe("assigned 2× Weekend Ticket · Weekend");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("tag");
  });

  it("renders a review-first create as an addition awaiting review", () => {
    const formatted = formatActivityRow(
      row("assigned_item.created", {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "pending",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("added 1× Weekend Ticket · Weekend");
  });

  it("renders approved without a quantity for a single unit", () => {
    const formatted = formatActivityRow(
      row("assigned_item.approved", {
        item_name: "VIP Wristband",
        event_date_label: "Sun, Jun 21",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("approved VIP Wristband · Sun, Jun 21");
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("check");
  });

  it("renders declined with a quantity when grouped", () => {
    const formatted = formatActivityRow(
      row("assigned_item.declined", {
        item_name: "VIP credential",
        event_date_label: "Weekend",
        quantity: 3,
      }),
    );
    expect(formatted.summary).toBe("declined 3× VIP credential · Weekend");
    expect(formatted.tone).toBe("red");
    expect(formatted.icon).toBe("x");
  });

  it("renders revoked without a date when the item is not date-scoped", () => {
    const formatted = formatActivityRow(
      row("assigned_item.revoked", {
        item_name: "Meal voucher",
        event_date_label: null,
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe("revoked Meal voucher");
    expect(formatted.icon).toBe("shield-off");
  });

  it("renders restored with the pending-review suffix", () => {
    const formatted = formatActivityRow(
      row("assigned_item.restored", {
        item_name: "Weekend Parking Ticket",
        event_date_label: "Weekend",
        quantity: 1,
      }),
    );
    expect(formatted.summary).toBe(
      "restored Weekend Parking Ticket · Weekend to pending review",
    );
    expect(formatted.tone).toBe("green");
    expect(formatted.icon).toBe("rotate");
  });

  it("renders removed with a fallback label when the snapshot is missing", () => {
    const formatted = formatActivityRow(row("assigned_item.removed", {}));
    expect(formatted.summary).toBe("removed an item");
    expect(formatted.tone).toBe("red");
  });
});
