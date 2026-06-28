import { describe, expect, it } from "vitest";
import { buildInsertMenuBlocks } from "./template-block-registry";

// A pass-through translate stand-in — the insert menu's labels come from i18n;
// these tests assert presence/section/capability, not the resolved copy.
const t = ((key: string) => key) as Parameters<typeof buildInsertMenuBlocks>[1];

describe("buildInsertMenuBlocks — attendee_details (spec 0037, task 05)", () => {
  it("offers Attendee details in the smart section for briefing_page templates", () => {
    const details = buildInsertMenuBlocks("briefing_page", t).find(
      (block) => block.kind === "attendee_details",
    );
    expect(details).toBeDefined();
    expect(details?.section).toBe("smart");
    expect(details?.capability).toBe("dynamic_placeholder");
    expect(details?.disabled).toBe(false);
  });

  it("does not offer Attendee details for non-briefing template types", () => {
    for (const type of [
      "order_page",
      "attendee_email",
      "order_email",
    ] as const) {
      const blocks = buildInsertMenuBlocks(type, t);
      expect(blocks.some((block) => block.kind === "attendee_details")).toBe(
        false,
      );
    }
  });

  it("keeps Assigned items available for briefing_page", () => {
    const blocks = buildInsertMenuBlocks("briefing_page", t);
    expect(blocks.some((block) => block.kind === "assigned_items")).toBe(true);
  });
});

describe("buildInsertMenuBlocks — partner worksheet (order) surfaces", () => {
  it("never offers a payment block (orders are worksheets, not payments)", () => {
    for (const type of [
      "briefing_page",
      "attendee_email",
      "order_page",
      "order_email",
    ] as const) {
      const kinds = buildInsertMenuBlocks(type, t).map((block) => block.kind);
      expect(kinds).not.toContain("payment_summary");
    }
  });
});
