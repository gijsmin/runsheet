/**
 * Image surface content — the selected image's header (label + duplicate/delete/
 * more via SelectedBlockControls) plus its inline config (alt text, width mode,
 * alignment) via BlockConfigPanel. The image preview and resize live in the
 * NodeView, not here. Desktop host is NodeSurfaceBubble; the mobile Sheet arrives
 * in Phase 6. Extracted from BlockBubbleContent so the image surface is its own
 * thing (and ready for the mobile Sheet).
 */
import { useTranslation } from "@runsheet/i18n";
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import type { SelectedBlock } from "../../../core/editor-state";
import { BlockConfigPanel } from "../../block-config-panel";
import { SelectedBlockControls } from "../../selected-block-controls";

export type ImageBubbleContentProps = {
  editor: Editor;
  selected: SelectedBlock;
  templateType: TemplateType;
  disabled: boolean;
};

export const ImageBubbleContent = ({
  editor,
  selected,
  templateType,
  disabled,
}: ImageBubbleContentProps) => {
  const t = useTranslation();
  return (
    <div className="w-72">
      <div className="flex items-center justify-between gap-2 border-border-1 border-b px-3 py-2">
        <span className="truncate font-medium text-sm text-text-1">
          {t("templates.blocks.image")}
        </span>
        <SelectedBlockControls
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
      </div>
      <BlockConfigPanel
        editor={editor}
        selected={selected}
        templateType={templateType}
        disabled={disabled}
      />
    </div>
  );
};
