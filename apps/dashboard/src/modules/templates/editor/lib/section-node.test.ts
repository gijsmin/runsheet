import { describe, expect, it } from "vitest";
import { createSectionNode } from "./section-node";

describe("createSectionNode", () => {
  it("creates a titled, shown section with an empty paragraph body", () => {
    const node = createSectionNode("New section");
    expect(node.type).toBe("section");
    expect(node.attrs.title).toBe("New section");
    expect(node.attrs.showTitle).toBe(true);
    expect(node.content).toEqual([{ type: "paragraph" }]);
  });

  it("defaults to everyone (no visibility rule)", () => {
    expect(createSectionNode("New section").attrs.visibility).toBeUndefined();
  });
});
