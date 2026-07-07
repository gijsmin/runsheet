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
      <div className={cx("-mx-6 md:-mx-12", isFirst && "-mt-6 md:-mt-12")}>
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
