import { describe, expect, it } from "vitest";
import { resolveGeneratedTableRenderPlan } from "./render-plan";

describe("resolveGeneratedTableRenderPlan", () => {
  it("returns none when the table has an error", () => {
    expect(
      resolveGeneratedTableRenderPlan({
        hasError: true,
        isInitialLoading: false,
        hasMobileRow: true,
        virtualized: true,
        isDesktopViewport: false,
      }),
    ).toEqual({ kind: "none" });
  });

  it("returns skeleton before any table surface while initially loading", () => {
    expect(
      resolveGeneratedTableRenderPlan({
        hasError: false,
        isInitialLoading: true,
        hasMobileRow: true,
        virtualized: true,
        isDesktopViewport: true,
      }),
    ).toEqual({ kind: "skeleton" });
  });

  it("renders paired mobile and desktop surfaces when a mobile row exists", () => {
    expect(
      resolveGeneratedTableRenderPlan({
        hasError: false,
        isInitialLoading: false,
        hasMobileRow: true,
        virtualized: true,
        isDesktopViewport: false,
      }),
    ).toEqual({
      kind: "responsive",
      mobile: "virtualized-mobile",
      desktop: "virtualized-desktop",
      mobileLoadMoreEnabled: true,
      desktopLoadMoreEnabled: false,
    });
  });

  it("renders only a desktop surface when no mobile row exists", () => {
    expect(
      resolveGeneratedTableRenderPlan({
        hasError: false,
        isInitialLoading: false,
        hasMobileRow: false,
        virtualized: false,
        isDesktopViewport: true,
      }),
    ).toEqual({
      kind: "desktop-only",
      desktop: "static-desktop",
    });
  });
});
