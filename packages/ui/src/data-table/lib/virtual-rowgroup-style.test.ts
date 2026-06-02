import { describe, expect, it } from "vitest";
import { getVirtualRowGroupStyle } from "./virtual-rowgroup-style";

describe("getVirtualRowGroupStyle", () => {
  it("omits fixed height while rendering every loaded row", () => {
    expect(getVirtualRowGroupStyle({ renderAll: true, totalSize: 200 })).toBe(
      undefined,
    );
  });

  it("locks the rowgroup height to the virtualizer total size", () => {
    expect(
      getVirtualRowGroupStyle({ renderAll: false, totalSize: 240 }),
    ).toEqual({
      height: "240px",
    });
  });
});
