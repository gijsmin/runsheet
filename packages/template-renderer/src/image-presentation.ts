import type { ImageAlignment, ImageWidthMode } from "./enums";
import type { ResolvedImage } from "./model";

export type ImagePresentation = {
  alignment: ImageAlignment;
  width: number | null;
  full: boolean;
  bleed: boolean;
};

/**
 * Pure presentation decisions for a resolved image. `normal` mode may carry a
 * pixel width and alignment; `full` spans the content column; `bleed` is the only
 * mode that escapes content padding for edge-to-edge rendering.
 */
export const imagePresentation = (
  node: Pick<ResolvedImage, "alignment" | "width" | "widthMode">,
): ImagePresentation => {
  const widthMode: ImageWidthMode = node.widthMode ?? "normal";
  if (widthMode === "full" || widthMode === "bleed") {
    return {
      alignment: "center",
      width: null,
      full: true,
      bleed: widthMode === "bleed",
    };
  }
  return {
    alignment: node.alignment ?? "center",
    width: node.width,
    full: false,
    bleed: false,
  };
};
