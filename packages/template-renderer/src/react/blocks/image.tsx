import { imagePresentation } from "../../image-presentation";
import type { ResolvedImage } from "../../model";
import { cx } from "../cx";

export const ImageBlock = ({
  node,
  isFirst,
}: {
  node: ResolvedImage;
  isFirst: boolean;
}) => {
  const alt = node.alt ?? "";
  const presentation = imagePresentation(node);
  if (presentation.bleed) {
    return (
      <div
        className={cx(
          "mx-[calc(-1*var(--tpl-card-pad))]",
          isFirst && "mt-[calc(-1*var(--tpl-card-pad))]",
        )}
      >
        <img src={node.url} alt={alt} className="block h-auto max-w-full" />
      </div>
    );
  }
  return (
    <img
      src={node.url}
      alt={alt}
      className={cx(
        "block h-auto max-w-full rounded-lg",
        presentation.full && "w-full",
        presentation.alignment === "left" && "mr-auto",
        presentation.alignment === "right" && "ml-auto",
        presentation.alignment === "center" && "mx-auto",
      )}
      style={
        presentation.width ? { width: `${presentation.width}px` } : undefined
      }
    />
  );
};
