import type { ResolvedParagraph } from "../../model";
import { cx } from "../cx";
import { renderInline } from "../inline";

export const Paragraph = ({
  node,
  muted,
}: {
  node: ResolvedParagraph;
  muted: boolean;
}) => (
  <p
    className={cx(
      "m-0 max-w-prose text-base leading-relaxed",
      muted
        ? "text-sm text-muted-foreground leading-normal"
        : "text-foreground",
    )}
  >
    {renderInline(node.content)}
  </p>
);
