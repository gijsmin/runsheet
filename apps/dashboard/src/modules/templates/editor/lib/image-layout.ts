import { cn } from "@runsheet/ui/lib/utils";
import type { CSSProperties } from "react";

/**
 * Presentation helpers for an embedded section image. These mirror the runtime
 * renderer (`apps/external/.../template-renderer/nodes.tsx`) so the editor
 * node-view and the static preview show the same intent as the published
 * email/page: `widthMode` "full" spans the content width, "bleed" escapes the
 * section-body gutter, and "normal" honours an explicit pixel `width` plus
 * `alignment`.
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

/** "full" and "bleed" both ignore explicit width/alignment. */
export const isSpanningWidth = (mode: ImageWidthMode): boolean =>
  mode === "full" || mode === "bleed";

/**
 * Class + inline style for the image *container* (the bordered box that holds
 * the preview, filename chip and controls). "Full" fills the content column;
 * "bleed" escapes the section-body gutter; "normal" hugs the explicit pixel
 * width and aligns via auto-margins, matching the runtime.
 */
export const imageContainerLayout = (
  mode: ImageWidthMode,
  alignment: ImageAlignment,
  width: number | null,
): { className: string; style: CSSProperties | undefined } => {
  if (mode === "bleed") {
    return {
      className:
        "-mx-3 w-[calc(100%+1.5rem)] max-w-none sm:-mx-4 sm:w-[calc(100%+2rem)]",
      style: undefined,
    };
  }
  if (mode === "full") {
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

export type ImageResizeSession = {
  move: (clientX: number) => void;
  flush: () => void;
  stop: () => void;
};

/**
 * Coalesces pointer movement into one width write per animation frame. Call
 * `flush()` on pointer-up to commit the latest movement before cleanup, or
 * `stop()` to cancel pending work on abort/unmount.
 */
export const createImageResizeSession = ({
  startX,
  startWidth,
  containerWidth,
  onResize,
  requestFrame = requestAnimationFrame,
  cancelFrame = cancelAnimationFrame,
}: {
  startX: number;
  startWidth: number;
  containerWidth: number;
  onResize: (width: number) => void;
  requestFrame?: (callback: () => void) => number;
  cancelFrame?: (frame: number) => void;
}): ImageResizeSession => {
  let latestX = startX;
  let frame: number | null = null;
  let pending = false;
  let stopped = false;

  const applyLatest = () => {
    frame = null;
    if (stopped || !pending) return;
    pending = false;
    onResize(clampImageWidth(startWidth + (latestX - startX), containerWidth));
  };

  return {
    move: (clientX) => {
      if (stopped) return;
      latestX = clientX;
      pending = true;
      if (frame === null) frame = requestFrame(applyLatest);
    },
    flush: () => {
      if (stopped || !pending) return;
      if (frame !== null) {
        cancelFrame(frame);
        frame = null;
      }
      applyLatest();
    },
    stop: () => {
      stopped = true;
      pending = false;
      if (frame !== null) {
        cancelFrame(frame);
        frame = null;
      }
    },
  };
};
