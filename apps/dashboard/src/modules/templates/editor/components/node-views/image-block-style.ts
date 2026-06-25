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
 * padding via negative margins that read the live `--tpl-pad` variable
 * (`-m-[var(--tpl-pad)]`), so it spans the full card width at any padding
 * density: the card publishes `--tpl-pad` per density (see
 * {@link ../../lib/template-style.getTemplatePaddingClass}) and these margins
 * track it automatically — no per-density values to keep in sync here. A
 * block-level, auto-width box grows by its negative side margins. The top /
 * bottom padding is only offset when the image is the first / last top-level
 * block — otherwise normal vertical rhythm (`my-2`) keeps it flush against its
 * neighbours.
 */
export const getImageBleedWrapperClass = ({
  isFirst,
  isLast,
}: ImageBlockEdges): string =>
  cn(
    "-mx-[var(--tpl-pad)] block",
    isFirst ? "-mt-[var(--tpl-pad)]" : "mt-4",
    isLast ? "-mb-[var(--tpl-pad)]" : "mb-4",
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
