import { type BlockNode, getBlockCategory } from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import type { EditorBlock } from "../../state/editor-block";
import { RichTextBody } from "../rich-text/rich-text-body";
import { ManagedPlaceholder } from "./managed-placeholder";

const ImageBody = ({
  node,
  resolveImageUrl,
}: {
  node: Extract<BlockNode, { type: "image" }>;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
}) => {
  const url = resolveImageUrl?.(node.attrs.fileId);
  if (url) {
    return (
      // biome-ignore lint/performance/noImgElement: editor preview of template media (no Next.js here).
      <img
        src={url}
        alt={node.attrs.alt ?? ""}
        className="max-h-40 rounded border border-border-1 object-contain"
      />
    );
  }
  return (
    <div className="flex h-24 items-center justify-center rounded border border-border-1 border-dashed text-text-4">
      <ImageIcon className="size-6" aria-hidden="true" />
    </div>
  );
};

export type CardBodyContext = {
  selected: boolean;
  readOnly: boolean;
  variableCatalog: VariableScopeGroup[];
  placeholder?: string | undefined;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  onContentChange: (id: string, node: BlockNode) => void;
};

/** Renders the kind-specific body inside a block card's chrome. */
export const CardBody = ({
  block,
  ctx,
}: {
  block: EditorBlock;
  ctx: CardBodyContext;
}) => {
  const node = block.node;
  switch (node.type) {
    case "section":
      return (
        <RichTextBody
          content={node.content}
          active={ctx.selected}
          readOnly={ctx.readOnly}
          placeholder={ctx.placeholder}
          variableCatalog={ctx.variableCatalog}
          onChange={(content) =>
            ctx.onContentChange(block.id, { ...node, content })
          }
        />
      );
    case "divider":
      return <hr className="my-1 border-border-2 border-t" />;
    case "image":
      return <ImageBody node={node} resolveImageUrl={ctx.resolveImageUrl} />;
    default: {
      const category = getBlockCategory(node.type);
      if (category === "system" || category === "hybrid") {
        return <ManagedPlaceholder kind={node.type} />;
      }
      // Other standalone editable blocks (callout / button / link) — the card
      // title + actions suffice for v1; their config panels land later.
      return null;
    }
  }
};
