import { cn } from "@runsheet/ui/lib/utils";
import type { BlockNode, InlineNode, Mark } from "@runsheet/validation";
import { BracesIcon } from "lucide-react";
import type { ReactNode } from "react";
import { humanizeVariableKey } from "./variable-label";

/**
 * Static, read-only render of a section body (the inactive-section preview). Pure
 * presentation of the text-structural blocks; links render as styled, non-
 * navigable text (this is an editor preview, not the published page).
 */

const VariablePill = ({ variableKey }: { variableKey: string }) => (
  <span className="mx-0.5 inline-flex select-none items-center gap-1 rounded-sm border border-brand/20 bg-brand-soft px-1 align-baseline font-medium text-[0.95em] text-brand-soft-fg">
    <BracesIcon className="size-[0.85em] shrink-0" aria-hidden="true" />
    {humanizeVariableKey(variableKey) || "Variable"}
  </span>
);

const withMarks = (text: ReactNode, marks: Mark[] | undefined): ReactNode => {
  let node = text;
  for (const mark of marks ?? []) {
    if (mark.type === "bold") node = <strong>{node}</strong>;
    else if (mark.type === "italic") node = <em>{node}</em>;
    else if (mark.type === "underline") node = <u>{node}</u>;
    else if (mark.type === "link")
      node = (
        <span className="text-[color:var(--tpl-accent)] underline">{node}</span>
      );
  }
  return node;
};

const InlineContent = ({ content }: { content: InlineNode[] | undefined }) => (
  <>
    {(content ?? []).map((node, index) =>
      node.type === "text" ? (
        <span key={index}>{withMarks(node.text, node.marks)}</span>
      ) : (
        <VariablePill key={index} variableKey={node.attrs.key} />
      ),
    )}
  </>
);

const ListItems = ({ node }: { node: BlockNode }): ReactNode => {
  if (node.type !== "bulletList" && node.type !== "orderedList") return null;
  return node.content.map((item, index) => (
    <li key={index}>
      {item.content.map((child, childIndex) => (
        <Block key={childIndex} node={child} />
      ))}
    </li>
  ));
};

const Block = ({ node }: { node: BlockNode }): ReactNode => {
  switch (node.type) {
    case "paragraph":
      return <p>{<InlineContent content={node.content} />}</p>;
    case "heading":
      return node.attrs.level === 2 ? (
        <h2>{<InlineContent content={node.content} />}</h2>
      ) : (
        <h3>{<InlineContent content={node.content} />}</h3>
      );
    case "bulletList":
      return (
        <ul className="list-disc pl-5">
          <ListItems node={node} />
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal pl-5">
          <ListItems node={node} />
        </ol>
      );
    default:
      return null;
  }
};

export const StaticRichText = ({ content }: { content: BlockNode[] }) => {
  if (content.length === 0) return null;
  return (
    <div
      className={cn(
        "space-y-2 text-sm text-[color:var(--tpl-text)]",
        "[&_h2]:font-semibold [&_h2]:text-base [&_h2]:text-[color:var(--tpl-text)]",
        "[&_h3]:font-semibold [&_h3]:text-sm [&_h3]:text-[color:var(--tpl-text)]",
      )}
    >
      {content.map((node, index) => (
        <Block key={index} node={node} />
      ))}
    </div>
  );
};
