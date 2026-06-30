import { useTranslation } from "@runsheet/i18n";
import {
  type BlockNode,
  type ButtonNode,
  getBlockCategory,
} from "@runsheet/validation";
import { ImageIcon } from "lucide-react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import {
  buttonVariantStyle,
  resolveButtonAccent,
} from "../../lib/button-accent";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import type { EditorBlock } from "../../state/editor-block";
import { RichTextBody } from "../rich-text/rich-text-body";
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
 * alignment / width). The required email confirmation button sits in a dashed
 * placeholder with an "action managed by Runsheet" subtitle.
 */
const ButtonCardBody = ({
  node,
  accentDefault,
}: {
  node: ButtonNode;
  /** Template accent — the effective colour when the button has no override. */
  accentDefault: string;
}) => {
  const t = useTranslation();
  const isEmail = node.type === "email_button";
  const variant = node.attrs.variant ?? "solid";
  const accent = resolveButtonAccent(node.attrs.accentColor, accentDefault);
  const align = node.attrs.alignment ?? "left";
  const full = node.attrs.widthMode === "full";
  const buttonStyle = buttonVariantStyle(variant, accent);
  const button = (
    <span
      className={`rounded-md px-4 py-2 font-medium text-sm ${
        full ? "block text-center" : "inline-flex"
      }`}
      style={buttonStyle}
    >
      {node.attrs.label}
    </span>
  );
  return (
    <div className="space-y-2">
      {isEmail ? (
        <p className="text-text-3 text-xs">
          {t("templates.editor.button.cardSubtitle")}
        </p>
      ) : null}
      {isEmail ? (
        <div
          className="rounded-md border border-border-2 border-dashed px-3 py-4"
          style={{ textAlign: align }}
        >
          {button}
        </div>
      ) : (
        <div style={{ textAlign: align }}>{button}</div>
      )}
    </div>
  );
};

export type CardBodyContext = {
  selected: boolean;
  readOnly: boolean;
  variableCatalog: VariableScopeGroup[];
  placeholder?: string | undefined;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  /** Template accent — the action-button fallback when it has no own accent. */
  accentDefault: string;
  /** Event monogram for the header logo tile (else a generic glyph). */
  eventInitials?: string | undefined;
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
          resolveImageUrl={ctx.resolveImageUrl}
          uploadHandler={ctx.uploadHandler}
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
      return <ButtonCardBody node={node} accentDefault={ctx.accentDefault} />;
    default: {
      const category = getBlockCategory(node.type);
      if (category === "system" || category === "hybrid") {
        // The "what it fills in" line is now the card subtitle; the body is just
        // the render preview (event-header identity / general-information table).
        return (
          <SystemBlockPreview
            kind={node.type}
            eventInitials={ctx.eventInitials}
          />
        );
      }
      // Other standalone editable blocks (callout / button / link) — the card
      // title + actions suffice for v1; their config panels land later.
      return null;
    }
  }
};
