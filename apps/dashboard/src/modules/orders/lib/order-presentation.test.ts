import { translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import {
  deriveOrderChips,
  formatAllocationCount,
} from "@/modules/orders/lib/order-presentation";

const NO_BADGES = {
  pendingReview: false,
  overdue: false,
  locked: false,
  needsPartnerChanges: false,
};

describe("deriveOrderChips", () => {
  it("returns no chips when no badge is set", () => {
    expect(deriveOrderChips(NO_BADGES, 0)).toEqual([]);
  });

  it("derives the needs-review chip with the pending total", () => {
    const chips = deriveOrderChips({ ...NO_BADGES, pendingReview: true }, 7);
    expect(chips).toEqual([
      { key: "needsReview", labelKey: "orders.chips.needsReview", count: 7 },
    ]);
  });

  it("orders review pressure before overdue, locked, and changes requested", () => {
    const chips = deriveOrderChips(
      {
        pendingReview: true,
        overdue: true,
        locked: true,
        needsPartnerChanges: true,
      },
      2,
    );
    expect(chips.map((chip) => chip.key)).toEqual([
      "needsReview",
      "overdue",
      "locked",
      "changesRequested",
    ]);
  });
});

describe("formatAllocationCount", () => {
  it("formats zero, one, and many", () => {
    expect(formatAllocationCount(0, translate)).toBe("No allocations");
    expect(formatAllocationCount(1, translate)).toBe("1 allocation");
    expect(formatAllocationCount(4, translate)).toBe("4 allocations");
  });
});
