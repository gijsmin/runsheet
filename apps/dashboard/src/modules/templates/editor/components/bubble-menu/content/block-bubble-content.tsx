/**
 * Block bubble body (kind-branching) — Layer D content for non-variable,
 * non-image blocks: callout tone, dynamic-block summary + Configure, or a static
 * block's header + SelectedBlockControls + inline fields. Variable and image have
 * their own content components. The host (NodeSurfaceBubble on desktop, the
 * MobileSurfaceBar on mobile) provides the chrome and positioning.
 */
import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { SettingsIcon, SparklesIcon } from "lucide-react";
import type { SelectedBlock } from "../../../core/editor-state";
import {
  hasInlineConfigFields,
  isComplexBlock,
} from "../../../lib/block-classification";
import { BlockConfigPanel } from "../../block-config-panel";
import { CalloutToneSelect } from "../../callout-tone-select";
import { SelectedBlockControls } from "../../selected-block-controls";

/** Accessible name for the block bubble chrome, by block kind. */
export const blockBubbleAriaLabel = (
  kind: string,
  t: ReturnType<typeof useTranslation>,
): string => {
  const blockLabel =
    kind === "variable"
      ? t("templates.actions.variable")
      : t(`templates.blocks.${kind}` as TranslationKey);
  return t("templates.editor.block.options", { block: blockLabel });
};

export type BlockBubbleContentProps = {
  editor: Editor;
  selected: SelectedBlock;
  templateType: TemplateType;
  /** Open the full configuration surface for a complex block. */
  onConfigure: () => void;
  disabled: boolean;
};

export const BlockBubbleContent = ({
  editor,
  selected,
  templateType,
  onConfigure,
  disabled,
}: BlockBubbleContentProps) => {
  const t = useTranslation();
  const { kind } = selected;

  // Callout: a minimal bar with only the tone dropdown — no header or actions.
  if (kind === "callout") {
    return (
      <div className="p-1.5">
        <CalloutToneSelect
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
      </div>
    );
  }

  const label = t(`templates.blocks.${kind}` as TranslationKey);
  const complex = isComplexBlock(kind);
  const hasInlineFields = hasInlineConfigFields(kind);

  return (
    <div className="w-72">
      <div className="flex items-center justify-between gap-2 border-border-1 border-b px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium text-sm text-text-1">
            {label}
          </span>
          {complex ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-status-yellow/30 bg-status-yellow-soft px-1.5 py-0.5 font-medium text-status-yellow-fg text-xxs">
              <SparklesIcon className="size-3" aria-hidden="true" />
              {t("templates.editor.block.resolvesAtRenderTime")}
            </span>
          ) : null}
        </div>
        <SelectedBlockControls
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
      </div>

      {complex ? (
        <div className="flex flex-col gap-2.5 p-3">
          <p className="text-text-3 text-xs">
            {kind === "attendee_table"
              ? t("templates.editor.blockConfig.attendeeTableSummary")
              : t("templates.editor.block.placeholderOnly")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled}
            onClick={onConfigure}
          >
            <SettingsIcon className="size-4" data-icon="inline-start" />
            {t("templates.editor.block.configure")}
          </Button>
        </div>
      ) : hasInlineFields ? (
        <BlockConfigPanel
          editor={editor}
          selected={selected}
          templateType={templateType}
          disabled={disabled}
        />
      ) : null}
    </div>
  );
};
