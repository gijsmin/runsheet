import { useTranslation } from "@runsheet/i18n";
import {
  type BlockNode,
  type ButtonNode,
  getBlockCategory,
} from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import type { EditorBlock } from "../../state/editor-block";
import { RichTextBody } from "../rich-text/rich-text-body";
import { ManagedPlaceholder } from "./managed-placeholder";
import { SystemBlockPreview } from "./system-block-preview";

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

/**
 * Card preview for an action button — the styled button (variant / accent /
 * alignment / width), plus, for the required email confirmation button, its
 * locked action line and a placement note while selected.
 */
const ButtonCardBody = ({
  node,
  selected,
}: {
  node: ButtonNode;
  selected: boolean;
}) => {
  const t = useTranslation();
  const variant = node.attrs.variant ?? "solid";
  const accent = node.attrs.accentColor ?? "#4F5BC4";
  const align = node.attrs.alignment ?? "left";
  const full = node.attrs.widthMode === "full";
  const buttonStyle =
    variant === "outline"
      ? { color: accent, border: `1px solid ${accent}` }
      : variant === "soft"
        ? { backgroundColor: "#eff1f6", color: accent }
        : { backgroundColor: accent, color: "#fff" };
  return (
    <div className="space-y-2">
      {node.type === "email_button" ? (
        <p className="text-text-3 text-xs">
          {t("templates.editor.button.cardSubtitle")}
        </p>
      ) : null}
      <div style={{ textAlign: align }}>
        <span
          className={`rounded-md px-4 py-2 font-medium text-sm ${
            full ? "block text-center" : "inline-flex"
          }`}
          style={buttonStyle}
        >
          {node.attrs.label}
        </span>
      </div>
      {node.type === "email_button" ? (
        <p className="text-text-4 text-xs">
          {t("templates.editor.button.cardActionUrl")}
        </p>
      ) : null}
      {selected && node.type === "email_button" ? (
        <p className="rounded-md bg-muted px-3 py-2 text-text-3 text-xs">
          {t("templates.editor.button.cardNote")}
        </p>
      ) : null}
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
    case "button":
    case "email_button":
    case "order_button":
      return <ButtonCardBody node={node} selected={ctx.selected} />;
    default: {
      const category = getBlockCategory(node.type);
      if (category === "system" || category === "hybrid") {
        return (
          <div className="space-y-2.5">
            <ManagedPlaceholder kind={node.type} />
            <SystemBlockPreview kind={node.type} />
          </div>
        );
      }
      // Other standalone editable blocks (callout / button / link) — the card
      // title + actions suffice for v1; their config panels land later.
      return null;
    }
  }
};
