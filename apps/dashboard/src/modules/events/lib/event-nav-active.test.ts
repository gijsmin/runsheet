import { describe, expect, it } from "vitest";
import { resolveNestedNavParentActive } from "@/modules/events/lib/event-nav-active";

describe("resolveNestedNavParentActive", () => {
  it("keeps the parent inactive when one of its children is active", () => {
    expect(
      resolveNestedNavParentActive({
        parentMatches: true,
        hasActiveChild: true,
      }),
    ).toBe(false);
  });
});
