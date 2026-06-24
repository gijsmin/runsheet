/**
 * Mobile contextual bar — the bubble-menu system's mobile node surface, docked
 * under the toolbar when a configurable block (or inline variable) is selected
 * (generalizes the legacy BlockContextBar). Variable reuses VariableBubbleContent;
 * callout shows the tone select; other configurable blocks show a label +
 * Configure (which opens the BlockConfigSurface bottom Sheet — the mobile form
 * for image/dynamic/conditional/etc.) + SelectedBlockControls. The close button
 * deselects. Selecting never auto-opens the Sheet.
 */
import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { Editor } from "@tiptap/react";
import { SettingsIcon, XIcon } from "lucide-react";
import type { SelectedBlock } from "../../../core/editor-state";
import { hasConfigurationForm } from "../../../lib/block-classification";
import type { VariableScopeGroup } from "../../../registries/template-variable-catalog";
import { CalloutToneSelect } from "../../callout-tone-select";
import { SelectedBlockControls } from "../../selected-block-controls";
import { blockBubbleAriaLabel } from "../content/block-bubble-content";
import { VariableBubbleContent } from "../content/variable-bubble-content";

export type MobileSurfaceBarProps = {
  editor: Editor;
  selected: SelectedBlock;
  variableCatalog: VariableScopeGroup[];
  /** Open the full configuration Sheet. */
  onConfigure: () => void;
  /** Deselect the block and hide the bar. */
  onDismiss: () => void;
  disabled: boolean;
};

const BAR_CLASS =
  "flex shrink-0 items-center gap-1 border-border-1 border-b bg-surface px-3 py-1.5";

export const MobileSurfaceBar = ({
  editor,
  selected,
  variableCatalog,
  onConfigure,
  onDismiss,
  disabled,
}: MobileSurfaceBarProps) => {
  const t = useTranslation();
  const { kind } = selected;
  const ariaLabel = blockBubbleAriaLabel(kind, t);

  const closeButton = (
    <Button
      type="button"
      size="icon-xs"
      variant="ghost"
      aria-label={t("templates.editor.block.deselect")}
      onClick={onDismiss}
    >
      <XIcon className="size-4" />
    </Button>
  );

  // Inline variable token: the shared change-combobox + delete, plus deselect.
  if (kind === "variable") {
    return (
      <div
        role="toolbar"
        aria-label={ariaLabel}
        className="flex shrink-0 items-center border-border-1 border-b bg-surface pr-3"
      >
        <VariableBubbleContent
          editor={editor}
          selected={selected}
          variableCatalog={variableCatalog}
          disabled={disabled}
        />
        <div className="flex-1" />
        {closeButton}
      </div>
    );
  }

  // Callout: a minimal bar with only the tone dropdown (plus deselect).
  if (kind === "callout") {
    return (
      <div role="toolbar" aria-label={ariaLabel} className={BAR_CLASS}>
        <CalloutToneSelect
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
        <div className="flex-1" />
        {closeButton}
      </div>
    );
  }

  const label = t(`templates.blocks.${kind}` as TranslationKey);
  return (
    <div role="toolbar" aria-label={ariaLabel} className={BAR_CLASS}>
      <span className="min-w-0 flex-1 truncate font-medium text-sm text-text-1">
        {label}
      </span>
      {hasConfigurationForm(kind) ? (
        <Button
          type="button"
          size="xs"
          variant="secondary"
          disabled={disabled}
          onClick={onConfigure}
        >
          <SettingsIcon className="size-3.5" data-icon="inline-start" />
          {t("templates.editor.block.configure")}
        </Button>
      ) : null}
      <SelectedBlockControls
        editor={editor}
        selected={selected}
        disabled={disabled}
      />
      {closeButton}
    </div>
  );
};
