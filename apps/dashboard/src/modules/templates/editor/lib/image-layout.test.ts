import { describe, expect, it } from "vitest";
import {
  clampImageWidth,
  createImageResizeSession,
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
  it("spans the column for full (ignoring width/alignment)", () => {
    expect(isSpanningWidth("full")).toBe(true);
    expect(isSpanningWidth("bleed")).toBe(true);
    const full = imageContainerLayout("full", "left", 200);
    expect(full.className).toContain("w-full");
    expect(full.className).not.toContain("-mx-");
    expect(full.style).toBeUndefined();
  });

  it("escapes the section body gutter for bleed images", () => {
    const bleed = imageContainerLayout("bleed", "left", 200);
    expect(bleed.className).toContain("-mx-3");
    expect(bleed.className).toContain("max-w-none");
    expect(bleed.style).toBeUndefined();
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

describe("createImageResizeSession", () => {
  it("coalesces pointer moves and applies the latest width on the frame", () => {
    const state: { frame?: () => void } = {};
    const widths: number[] = [];
    const session = createImageResizeSession({
      startX: 100,
      startWidth: 240,
      containerWidth: 600,
      onResize: (width) => widths.push(width),
      requestFrame: (callback) => {
        state.frame = callback;
        return 1;
      },
      cancelFrame: () => undefined,
    });

    session.move(120);
    session.move(180);
    const frame = state.frame;
    if (!frame) throw new Error("Expected a frame callback");
    frame();

    expect(widths).toEqual([320]);
  });

  it("flushes the latest pending width immediately", () => {
    let canceled = false;
    const widths: number[] = [];
    const session = createImageResizeSession({
      startX: 100,
      startWidth: 240,
      containerWidth: 600,
      onResize: (width) => widths.push(width),
      requestFrame: () => 7,
      cancelFrame: (frame) => {
        canceled = frame === 7;
      },
    });

    session.move(180);
    session.flush();

    expect(canceled).toBe(true);
    expect(widths).toEqual([320]);
  });

  it("does not write a duplicate width when flushed after the frame runs", () => {
    const state: { frame?: () => void } = {};
    const widths: number[] = [];
    const session = createImageResizeSession({
      startX: 100,
      startWidth: 240,
      containerWidth: 600,
      onResize: (width) => widths.push(width),
      requestFrame: (callback) => {
        state.frame = callback;
        return 1;
      },
      cancelFrame: () => undefined,
    });

    session.move(180);
    const frame = state.frame;
    if (!frame) throw new Error("Expected a frame callback");
    frame();
    session.flush();

    expect(widths).toEqual([320]);
  });

  it("cancels a pending frame on stop", () => {
    let canceled = false;
    const widths: number[] = [];
    const session = createImageResizeSession({
      startX: 100,
      startWidth: 240,
      containerWidth: 600,
      onResize: (width) => widths.push(width),
      requestFrame: () => 7,
      cancelFrame: (frame) => {
        canceled = frame === 7;
      },
    });

    session.move(180);
    session.stop();

    expect(canceled).toBe(true);
    expect(widths).toEqual([]);
  });
});
