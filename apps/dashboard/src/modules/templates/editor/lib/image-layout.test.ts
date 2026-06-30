import { describe, expect, it } from "vitest";
import {
  clampImageWidth,
  imageContainerLayout,
  isSpanningWidth,
  MAX_IMAGE_WIDTH,
  MIN_IMAGE_WIDTH,
  normalizeAlignment,
  normalizeWidth,
  normalizeWidthMode,
} from "./image-layout";

describe("normalize", () => {
  it("defaults width mode to normal and alignment to center", () => {
    expect(normalizeWidthMode(null)).toBe("normal");
    expect(normalizeWidthMode("nonsense")).toBe("normal");
    expect(normalizeWidthMode("full")).toBe("full");
    expect(normalizeWidthMode("bleed")).toBe("bleed");
    expect(normalizeAlignment(null)).toBe("center");
    expect(normalizeAlignment("left")).toBe("left");
    expect(normalizeAlignment("right")).toBe("right");
  });

  it("rounds finite widths and rejects the rest", () => {
    expect(normalizeWidth(320.4)).toBe(320);
    expect(normalizeWidth(null)).toBeNull();
    expect(normalizeWidth(Number.NaN)).toBeNull();
    expect(normalizeWidth("320")).toBeNull();
  });
});

describe("imageContainerLayout", () => {
  it("spans the column for full and bleed (ignoring width/alignment)", () => {
    expect(isSpanningWidth("full")).toBe(true);
    expect(isSpanningWidth("bleed")).toBe(true);
    const full = imageContainerLayout("full", "left", 200);
    expect(full.className).toContain("w-full");
    expect(full.style).toBeUndefined();
  });

  it("aligns via auto-margins and applies the pixel width in normal mode", () => {
    expect(imageContainerLayout("normal", "left", null).className).toContain(
      "mr-auto",
    );
    expect(imageContainerLayout("normal", "right", null).className).toContain(
      "ml-auto",
    );
    expect(imageContainerLayout("normal", "center", null).className).toContain(
      "mx-auto",
    );
    expect(imageContainerLayout("normal", "center", 240).style).toEqual({
      width: "240px",
    });
  });
});

describe("clampImageWidth", () => {
  it("clamps to the domain minimum and the container width", () => {
    expect(clampImageWidth(10, 600)).toBe(MIN_IMAGE_WIDTH);
    expect(clampImageWidth(5000, 600)).toBe(600);
    expect(clampImageWidth(320.6, 600)).toBe(321);
  });

  it("never exceeds the schema maximum", () => {
    expect(clampImageWidth(9999, 10000)).toBe(MAX_IMAGE_WIDTH);
  });

  it("keeps the minimum usable even when the container is tiny", () => {
    expect(clampImageWidth(100, 10)).toBe(MIN_IMAGE_WIDTH);
  });
});
