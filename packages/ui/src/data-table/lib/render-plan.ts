export type GeneratedTableSurface =
  | "static-desktop"
  | "static-mobile"
  | "virtualized-desktop"
  | "virtualized-mobile";

export type GeneratedTableRenderPlan =
  | { kind: "none" }
  | { kind: "skeleton" }
  | {
      kind: "desktop-only";
      desktop: Extract<
        GeneratedTableSurface,
        "static-desktop" | "virtualized-desktop"
      >;
    }
  | {
      kind: "responsive";
      mobile: Extract<
        GeneratedTableSurface,
        "static-mobile" | "virtualized-mobile"
      >;
      desktop: Extract<
        GeneratedTableSurface,
        "static-desktop" | "virtualized-desktop"
      >;
      mobileLoadMoreEnabled: boolean;
      desktopLoadMoreEnabled: boolean;
    };

export const resolveGeneratedTableRenderPlan = ({
  hasError,
  isInitialLoading,
  hasMobileRow,
  virtualized,
  isDesktopViewport,
}: {
  hasError: boolean;
  isInitialLoading: boolean;
  hasMobileRow: boolean;
  virtualized: boolean;
  isDesktopViewport: boolean;
}): GeneratedTableRenderPlan => {
  if (hasError) return { kind: "none" };
  if (isInitialLoading) return { kind: "skeleton" };

  if (hasMobileRow) {
    return {
      kind: "responsive",
      mobile: virtualized ? "virtualized-mobile" : "static-mobile",
      desktop: virtualized ? "virtualized-desktop" : "static-desktop",
      mobileLoadMoreEnabled: !isDesktopViewport,
      desktopLoadMoreEnabled: isDesktopViewport,
    };
  }

  return {
    kind: "desktop-only",
    desktop: virtualized ? "virtualized-desktop" : "static-desktop",
  };
};
