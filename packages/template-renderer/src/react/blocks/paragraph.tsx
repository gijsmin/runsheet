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
      "m-0 max-w-[66ch] text-[15.5px] leading-[1.68]",
      muted
        ? "text-[14px] text-[color:var(--tpl-muted)] leading-[1.55]"
        : "text-[color:var(--tpl-text)]",
    )}
  >
    {renderInline(node.content)}
  </p>
);
