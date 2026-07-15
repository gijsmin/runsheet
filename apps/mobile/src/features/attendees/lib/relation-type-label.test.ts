import { describe, expect, it } from "vitest";
import { relationTypeLabel } from "./relation-type-label";

describe("relationTypeLabel", () => {
  it("humanizes controlled keys and passes null through", () => {
    expect(relationTypeLabel("plus_one")).toBe("Plus one");
    expect(relationTypeLabel("parent_guardian")).toBe("Parent guardian");
    expect(relationTypeLabel("artist")).toBe("Artist");
    expect(relationTypeLabel(null)).toBeNull();
    expect(relationTypeLabel("")).toBeNull();
  });
});
