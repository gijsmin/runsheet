import { describe, expect, it } from "vitest";
import { resolveChromeSurface } from "./chrome-surface";

const base = {
  platform: "ios" as const,
  glassChromeEnabled: true,
  liquidGlassAvailable: false,
  reduceTransparency: false,
};

describe("resolveChromeSurface", () => {
  it("uses liquid glass on iOS 26 when available", () => {
    expect(resolveChromeSurface({ ...base, liquidGlassAvailable: true })).toBe(
      "glass",
    );
  });

  it("falls back to blur on older iOS", () => {
    expect(resolveChromeSurface(base)).toBe("blur");
  });

  it("is opaque on Android", () => {
    expect(
      resolveChromeSurface({
        ...base,
        platform: "android",
        liquidGlassAvailable: true,
      }),
    ).toBe("opaque");
  });

  it("is opaque under reduced transparency, even with glass available", () => {
    expect(
      resolveChromeSurface({
        ...base,
        liquidGlassAvailable: true,
        reduceTransparency: true,
      }),
    ).toBe("opaque");
  });

  it("is opaque when the glass flag is off", () => {
    expect(
      resolveChromeSurface({
        ...base,
        glassChromeEnabled: false,
        liquidGlassAvailable: true,
      }),
    ).toBe("opaque");
  });
});
