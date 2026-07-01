import { describe, expect, it } from "vitest";
import { imagePresentation } from "./image-presentation";
import type { ResolvedImage } from "./model";

const image = (overrides: Partial<ResolvedImage> = {}): ResolvedImage => ({
  type: "image",
  url: "https://files.example.test/map.jpg",
  alt: null,
  width: null,
  widthMode: null,
  alignment: null,
  ...overrides,
});

describe("imagePresentation", () => {
  it("defaults to centered normal-width rendering", () => {
    expect(imagePresentation(image())).toEqual({
      alignment: "center",
      width: null,
      full: false,
      bleed: false,
    });
  });

  it("honors normal-mode pixel width and alignment", () => {
    expect(
      imagePresentation(
        image({ widthMode: "normal", width: 320, alignment: "right" }),
      ),
    ).toEqual({
      alignment: "right",
      width: 320,
      full: false,
      bleed: false,
    });
  });

  it("distinguishes full width from edge-to-edge bleed", () => {
    expect(imagePresentation(image({ widthMode: "full", width: 320 }))).toEqual(
      {
        alignment: "center",
        width: null,
        full: true,
        bleed: false,
      },
    );
    expect(
      imagePresentation(image({ widthMode: "bleed", alignment: "left" })),
    ).toEqual({
      alignment: "center",
      width: null,
      full: true,
      bleed: true,
    });
  });
});
