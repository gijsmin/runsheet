import { describe, expect, it } from "vitest";
import {
  getImageBleedRadiusStyle,
  getImageBleedWrapperClass,
} from "./image-block-style";

// Bleed margins read the live `--tpl-pad` variable so they track the card's
// padding density (see image-block-style.ts); the top/bottom only bleed on the
// first/last block, otherwise normal `mt-4`/`mb-4` rhythm applies.
describe("getImageBleedWrapperClass", () => {
  it("offsets top and bottom padding for an only-child image", () => {
    const cls = getImageBleedWrapperClass({ isFirst: true, isLast: true });
    expect(cls).toContain("-mx-[var(--tpl-pad)]");
    expect(cls).toContain("-mt-[var(--tpl-pad)]");
    expect(cls).toContain("-mb-[var(--tpl-pad)]");
  });

  it("keeps inner vertical rhythm for a mid-document image", () => {
    const cls = getImageBleedWrapperClass({ isFirst: false, isLast: false });
    expect(cls).toContain("-mx-[var(--tpl-pad)]");
    expect(cls).toContain("mt-4");
    expect(cls).toContain("mb-4");
    expect(cls).not.toContain("-mt-[var(--tpl-pad)]");
    expect(cls).not.toContain("-mb-[var(--tpl-pad)]");
  });

  it("offsets only the top for a first-but-not-last image", () => {
    const cls = getImageBleedWrapperClass({ isFirst: true, isLast: false });
    expect(cls).toContain("-mt-[var(--tpl-pad)]");
    expect(cls).toContain("mb-4");
    expect(cls).not.toContain("-mb-[var(--tpl-pad)]");
  });
});

describe("getImageBleedRadiusStyle", () => {
  it("rounds all four corners for an only-child image", () => {
    const style = getImageBleedRadiusStyle({ isFirst: true, isLast: true });
    expect(style.borderTopLeftRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderTopRightRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderBottomLeftRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderBottomRightRadius).toBe("var(--tpl-card-radius)");
  });

  it("rounds only the top corners for the first block", () => {
    const style = getImageBleedRadiusStyle({ isFirst: true, isLast: false });
    expect(style.borderTopLeftRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderTopRightRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderBottomLeftRadius).toBe("0px");
    expect(style.borderBottomRightRadius).toBe("0px");
  });

  it("rounds only the bottom corners for the last block", () => {
    const style = getImageBleedRadiusStyle({ isFirst: false, isLast: true });
    expect(style.borderTopLeftRadius).toBe("0px");
    expect(style.borderTopRightRadius).toBe("0px");
    expect(style.borderBottomLeftRadius).toBe("var(--tpl-card-radius)");
    expect(style.borderBottomRightRadius).toBe("var(--tpl-card-radius)");
  });

  it("leaves a mid-document image square on every corner", () => {
    const style = getImageBleedRadiusStyle({ isFirst: false, isLast: false });
    expect(Object.values(style)).toEqual(["0px", "0px", "0px", "0px"]);
  });
});
