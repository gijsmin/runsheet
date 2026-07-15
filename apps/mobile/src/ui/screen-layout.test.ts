import { describe, expect, it } from "vitest";
import { resolveScreenLayout } from "./screen-layout";

const layout = (
  patch: Partial<Parameters<typeof resolveScreenLayout>[0]> = {},
) =>
  resolveScreenLayout({
    padded: true,
    centered: false,
    maxContentWidth: undefined,
    screenInset: 16,
    ...patch,
  });

describe("resolveScreenLayout", () => {
  it("centers by growing the canvas, so short screens still scroll", () => {
    expect(layout({ centered: true }).canvas).toMatchObject({
      flexGrow: 1,
      justifyContent: "center",
    });
    // `flex: 1` would cap the canvas at the viewport and clip a tall form.
    expect(layout({ centered: true }).canvas).not.toHaveProperty("flex");
    expect(layout({ centered: false }).canvas).not.toHaveProperty("flexGrow");
  });

  it("keeps the width cap off the canvas that grows and centers", () => {
    const centeredAndCapped = layout({ centered: true, maxContentWidth: 420 });
    expect(centeredAndCapped.canvas).not.toHaveProperty("maxWidth");
    expect(centeredAndCapped.canvas).not.toHaveProperty("alignSelf");
    expect(centeredAndCapped.column).toEqual({
      alignSelf: "center",
      maxWidth: 420,
      width: "100%",
    });
  });

  it("skips the column entirely when nothing caps the width", () => {
    expect(layout().column).toBeNull();
  });

  it("drops padding for edge-to-edge lists", () => {
    expect(layout({ padded: false }).canvas).not.toHaveProperty("padding");
    expect(layout({ padded: true }).canvas).toMatchObject({ padding: 16 });
  });
});
