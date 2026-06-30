import { cn } from "@runsheet/ui/lib/utils";
import type { CSSProperties } from "react";

/**
 * Presentation helpers for an embedded section image. These mirror the runtime
 * renderer (`apps/external/.../template-renderer/nodes.tsx`) so the editor
 * node-view and the static preview show exactly what the published email/page
 * will: `widthMode` "full"/"bleed" span the content width; "normal" honours an
 * explicit pixel `width` and positions the image with `alignment`.
 */

export type ImageWidthMode = "normal" | "full" | "bleed";
export type ImageAlignment = "left" | "center" | "right";

/** Domain bounds for an explicit image width (see the `image` schema). */
export const MIN_IMAGE_WIDTH = 40;
export const MAX_IMAGE_WIDTH = 2000;

export const normalizeWidthMode = (value: unknown): ImageWidthMode =>
  value === "full" || value === "bleed" ? value : "normal";

export const normalizeAlignment = (value: unknown): ImageAlignment =>
  value === "left" || value === "right" ? value : "center";

export const normalizeWidth = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.round(value)
    : null;

/** "full" and "bleed" both span the available width (alignment/width ignored). */
export const isSpanningWidth = (mode: ImageWidthMode): boolean =>
  mode === "full" || mode === "bleed";

/**
 * Class + inline style for the image *container* (the bordered box that holds the
 * preview, filename chip and controls). Spanning modes fill the column; "normal"
 * hugs the explicit pixel width and aligns via auto-margins, matching the runtime.
 */
export const imageContainerLayout = (
  mode: ImageWidthMode,
  alignment: ImageAlignment,
  width: number | null,
): { className: string; style: CSSProperties | undefined } => {
  if (isSpanningWidth(mode)) {
    return { className: "w-full", style: undefined };
  }
  const align =
    alignment === "left"
      ? "mr-auto"
      : alignment === "right"
        ? "ml-auto"
        : "mx-auto";
  return {
    className: cn("max-w-full", align),
    style: width ? { width: `${width}px` } : undefined,
  };
};

/**
 * Clamp a dragged/typed pixel width to the domain bounds and the available
 * container width, so an image never exceeds its column or the schema maximum.
 */
export const clampImageWidth = (
  raw: number,
  containerWidth: number,
): number => {
  const max = Math.min(
    MAX_IMAGE_WIDTH,
    Math.max(MIN_IMAGE_WIDTH, containerWidth),
  );
  return Math.round(Math.min(Math.max(raw, MIN_IMAGE_WIDTH), max));
};
