import { describe, expect, it } from "vitest";
import {
  BLOCK_CATEGORY_BY_KIND,
  type BlockCategory,
  getBlockCategory,
  TEMPLATE_BLOCK_REGISTRY,
} from "../templates";

describe("block categories", () => {
  it("classifies data-driven blocks as system", () => {
    expect(getBlockCategory("attendee_details")).toBe("system");
    expect(getBlockCategory("assigned_items")).toBe("system");
    expect(getBlockCategory("order_summary")).toBe("system");
  });

  it("classifies user-owned content blocks as editable", () => {
    expect(getBlockCategory("paragraph")).toBe("editable");
    expect(getBlockCategory("image")).toBe("editable");
    expect(getBlockCategory("divider")).toBe("editable");
    // The generic body button is user-owned (the author sets its link); the
    // context action buttons are hybrid (see below).
    expect(getBlockCategory("button")).toBe("editable");
  });

  it("classifies context action buttons as hybrid", () => {
    expect(getBlockCategory("email_button")).toBe("hybrid");
    expect(getBlockCategory("order_button")).toBe("hybrid");
  });

  it("assigns exactly one valid category to every registered block kind", () => {
    for (const descriptor of TEMPLATE_BLOCK_REGISTRY) {
      const category: BlockCategory = getBlockCategory(descriptor.kind);
      expect(["system", "editable", "hybrid"]).toContain(category);
      expect(BLOCK_CATEGORY_BY_KIND[descriptor.kind]).toBe(category);
    }
  });
});
