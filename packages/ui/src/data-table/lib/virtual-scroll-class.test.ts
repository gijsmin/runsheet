import { describe, expect, it } from "vitest";
import { getVirtualScrollContainerClassName } from "./virtual-scroll-class";

describe("getVirtualScrollContainerClassName", () => {
  it("omits internal scrolling when an external scroll element is supplied", () => {
    expect(
      getVirtualScrollContainerClassName({ hasExternalScrollRef: true }),
    ).toBe("");
  });

  it("applies internal scrolling when no external scroll element is supplied", () => {
    expect(
      getVirtualScrollContainerClassName({ hasExternalScrollRef: false }),
    ).toBe("max-h-full overflow-auto");
  });
});
