import { Fragment, type ReactNode } from "react";
import type { ResolvedInlineNode, ResolvedMark } from "../model";
import { isAccentedInlineName } from "../presentation";

const linkClass =
  "text-[color:var(--tpl-accent)] underline underline-offset-2";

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
        if (mark.href.startsWith("#")) {
          return (
            <a key={markIndex} href={mark.href} className={linkClass}>
              {acc}
            </a>
          );
        }
        return (
          <a
            key={markIndex}
            href={mark.href}
            className={linkClass}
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

/** Renders resolved inline text nodes and marks. */
export const renderInline = (
  content: ResolvedInlineNode[],
  options: { inHeading?: boolean } = {},
): ReactNode => (
  <>
    {content.map((node, index) => {
      const run: ReactNode = isAccentedInlineName(
        node,
        options.inHeading === true,
      ) ? (
        <span style={{ color: "var(--tpl-accent)" }}>{node.text}</span>
      ) : (
        node.text
      );
      return <Fragment key={index}>{withMarks(run, node.marks)}</Fragment>;
    })}
  </>
);
