import { Fragment, type ReactNode } from "react";
import type { ResolvedInlineNode, ResolvedMark } from "./model";
import { isAccentedInlineName } from "./node-utils";

/** Wraps a text run in its marks (bold/italic/underline/link), innermost last. */
const withMarks = (
  text: ReactNode,
  marks: ResolvedMark[] | undefined,
): ReactNode => {
  if (!marks?.length) return text;
  return marks.reduce<ReactNode>((acc, mark, markIndex) => {
    switch (mark.type) {
      case "bold":
        return <strong key={markIndex}>{acc}</strong>;
      case "italic":
        return <em key={markIndex}>{acc}</em>;
      case "underline":
        return <u key={markIndex}>{acc}</u>;
      case "link":
        return (
          <a
            key={markIndex}
            href={mark.href}
            className="underline underline-offset-2"
            style={{ color: "var(--tpl-accent)" }}
            target="_blank"
            rel="noreferrer noopener"
          >
            {acc}
          </a>
        );
      default:
        return acc;
    }
  }, text);
};

/**
 * Renders resolved inline content (text runs only — variables are already
 * substituted upstream). Inside a heading, variable-resolved runs (e.g. the
 * attendee's name) render in the accent color; elsewhere they are normal text.
 */
export const InlineContent = ({
  content,
  inHeading = false,
}: {
  content: ResolvedInlineNode[];
  inHeading?: boolean;
}) => (
  <>
    {content.map((node, index) => {
      const run: ReactNode = isAccentedInlineName(node, inHeading) ? (
        <span style={{ color: "var(--tpl-accent)" }}>{node.text}</span>
      ) : (
        node.text
      );
      return <Fragment key={index}>{withMarks(run, node.marks)}</Fragment>;
    })}
  </>
);
