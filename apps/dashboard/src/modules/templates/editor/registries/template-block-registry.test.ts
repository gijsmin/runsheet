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

  it("no longer offers Assigned items (block kind removed)", () => {
    // `assigned_items` is no longer a `BlockKind`, so compare as a string — the
    // insert menu must never surface the removed kind for any template type.
    for (const type of [
      "briefing_page",
      "order_page",
      "attendee_email",
      "order_email",
    ] as const) {
      const kinds = buildInsertMenuBlocks(type, t).map(
        (block) => block.kind as string,
      );
      expect(kinds).not.toContain("assigned_items");
    }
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
