import { cn } from "@runsheet/ui/lib/utils";
import type { BlockNode, InlineNode, Mark } from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { ReactNode } from "react";
import { VARIABLE_PILL_STYLE } from "../../lib/editor-control-styles";
import {
  imageContainerLayout,
  normalizeAlignment,
  normalizeWidth,
  normalizeWidthMode,
} from "../../lib/image-layout";
import { humanizeVariableKey } from "./variable-label";

/**
 * Static, read-only render of a section body (the inactive-section preview). Pure
 * presentation of the text-structural blocks plus embedded images; links render
 * as styled, non-navigable text (this is an editor preview, not the published
 * page).
 */

type Resolve = ((fileId: string) => string | undefined) | undefined;

const VariablePill = ({ variableKey }: { variableKey: string }) => (
  <span
    className="mx-0.5 inline-flex select-none items-center rounded-sm border px-1 align-baseline font-medium font-mono text-[0.95em]"
    style={VARIABLE_PILL_STYLE}
  >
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

/** Read-only embedded image: the preview when a URL resolves, else the v3 soft
 *  placeholder; always carries the filename chip. No edit controls. */
const StaticImage = ({
  node,
  resolveImageUrl,
}: {
  node: Extract<BlockNode, { type: "image" }>;
  resolveImageUrl: Resolve;
}) => {
  const filename = node.attrs.filename ?? "";
  const url = node.attrs.fileId
    ? resolveImageUrl?.(node.attrs.fileId)
    : undefined;
  const layout = imageContainerLayout(
    normalizeWidthMode(node.attrs.widthMode),
    normalizeAlignment(node.attrs.alignment),
    normalizeWidth(node.attrs.width),
  );
  return (
    <div
      className={cn(
        "relative my-2 overflow-hidden rounded-md border border-border-2 bg-surface-2",
        layout.className,
      )}
      style={layout.style}
    >
      {url ? (
        <img
          src={url}
          alt={node.attrs.alt ?? filename}
          className="block w-full"
        />
      ) : (
        <div
          className="flex h-24 w-full items-center justify-center text-text-4"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, color-mix(in srgb, currentColor 8%, transparent) 0 8px, transparent 8px 16px)",
          }}
          aria-hidden="true"
        >
          <ImageIcon className="size-6" />
        </div>
      )}
      {filename ? (
        <span className="absolute bottom-2 left-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-foreground/85 px-2 py-1 font-medium text-[11px] text-background">
          <ImageIcon className="size-3 shrink-0" aria-hidden="true" />
          <span className="truncate">{filename}</span>
        </span>
      ) : null}
    </div>
  );
};

const ListItems = ({
  node,
  resolveImageUrl,
}: {
  node: BlockNode;
  resolveImageUrl: Resolve;
}): ReactNode => {
  if (node.type !== "bulletList" && node.type !== "orderedList") return null;
  return node.content.map((item, index) => (
    <li key={index}>
      {item.content.map((child, childIndex) => (
        <Block
          key={childIndex}
          node={child}
          resolveImageUrl={resolveImageUrl}
        />
      ))}
    </li>
  ));
};

const Block = ({
  node,
  resolveImageUrl,
}: {
  node: BlockNode;
  resolveImageUrl: Resolve;
}): ReactNode => {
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
          <ListItems node={node} resolveImageUrl={resolveImageUrl} />
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal pl-5">
          <ListItems node={node} resolveImageUrl={resolveImageUrl} />
        </ol>
      );
    case "image":
      return <StaticImage node={node} resolveImageUrl={resolveImageUrl} />;
    default:
      return null;
  }
};

export const StaticRichText = ({
  content,
  resolveImageUrl,
}: {
  content: BlockNode[];
  resolveImageUrl?: Resolve;
}) => {
  if (content.length === 0) return null;
  return (
    <div
      className={cn(
        // leading-6 mirrors the active editor (EDITOR_PROSE) so a section's line
        // height doesn't shift between its selected (Tiptap) and idle (static) views.
        "space-y-2 text-sm text-[color:var(--tpl-text)] leading-6",
        "[&_h2]:font-semibold [&_h2]:text-base [&_h2]:text-[color:var(--tpl-text)]",
        "[&_h3]:font-semibold [&_h3]:text-sm [&_h3]:text-[color:var(--tpl-text)]",
      )}
    >
      {content.map((node, index) => (
        <Block key={index} node={node} resolveImageUrl={resolveImageUrl} />
      ))}
    </div>
  );
};
