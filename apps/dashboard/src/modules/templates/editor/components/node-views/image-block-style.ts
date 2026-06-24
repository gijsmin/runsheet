import { cn } from "@runsheet/ui/lib/utils";
import type { CSSProperties } from "react";

/**
 * Whether a top-level image is the first / last block in the document. Drives
 * the vertical extent of "bleed" (edge-to-edge) width: an image that opens the
 * document bleeds over the card's top padding, one that closes it bleeds over
 * the bottom. Nested images (inside a callout/conditional) are never first/last
 * here, so they only bleed horizontally.
 */
export type ImageBlockEdges = { isFirst: boolean; isLast: boolean };

/**
 * Wrapper classes for a "bleed" image. The image escapes the content card's
 * padding (`CONTENT_PADDING` = `p-6 md:p-8` → 1.5rem / 2rem) via negative
 * margins: a block-level, auto-width box grows by its negative side margins, so
 * the image spans the full card width with no `calc()`. The top / bottom
 * padding is only offset when the image is the first / last top-level block —
 * otherwise normal vertical rhythm (`my-2`) keeps it flush against its
 * neighbours. Mirrors the card padding in
 * {@link ../../lib/template-style.CONTENT_PADDING}; keep the two in sync.
 */
export const getImageBleedWrapperClass = ({
  isFirst,
  isLast,
}: ImageBlockEdges): string =>
  cn(
    "-mx-6 block md:-mx-8",
    isFirst ? "-mt-6 md:-mt-8" : "mt-2",
    isLast ? "-mb-6 md:-mb-8" : "mb-2",
  );

/**
 * Per-corner radius for a bleed image: matches the card radius only on the
 * edges that meet the card (top when first, bottom when last) so the image
 * tucks into the card's rounded corners; the other corners stay square against
 * neighbouring blocks. Reads the live `--tpl-card-radius` style variable.
 */
export const getImageBleedRadiusStyle = ({
  isFirst,
  isLast,
}: ImageBlockEdges): CSSProperties => {
  const top = isFirst ? "var(--tpl-card-radius)" : "0px";
  const bottom = isLast ? "var(--tpl-card-radius)" : "0px";
  return {
    borderTopLeftRadius: top,
    borderTopRightRadius: top,
    borderBottomLeftRadius: bottom,
    borderBottomRightRadius: bottom,
  };
};
