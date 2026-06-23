import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { Editor } from "@tiptap/react";
import { SettingsIcon, Trash2Icon, XIcon } from "lucide-react";
import type { SelectedBlock } from "../core/editor-state";
import { hasConfigurationForm } from "../lib/block-classification";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import { CalloutToneSelect } from "./callout-tone-select";
import { SelectedBlockControls } from "./selected-block-controls";
import { VariableSelect } from "./variable-select";

/**
 * Mobile contextual bar, docked under the toolbar when a configurable block (or
 * inline variable) is selected. Selecting never auto-opens the Sheet;
 * "Configure" opens the full form. Move/duplicate/delete come from
 * {@link SelectedBlockControls}; the close button deselects.
 */
export const BlockContextBar = ({
  editor,
  selected,
  variableCatalog,
  onConfigure,
  onDismiss,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  variableCatalog: VariableScopeGroup[];
  /** Open the full configuration Sheet. */
  onConfigure: () => void;
  /** Deselect the block and hide the bar. */
  onDismiss: () => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const { kind } = selected;
  const label = t(`templates.blocks.${kind}` as TranslationKey);
  const showConfigure = hasConfigurationForm(kind);
  const isVariable = kind === "variable";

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

  if (isVariable) {
    const remove = () =>
      editor
        .chain()
        .focus()
        .setNodeSelection(selected.pos)
        .deleteSelection()
        .run();
    return (
      <div
        role="toolbar"
        aria-label={t("templates.editor.block.options", {
          block: t("templates.actions.variable"),
        })}
        className="flex shrink-0 items-center gap-1 border-border-1 border-b bg-surface px-3 py-1.5"
      >
        <VariableSelect
          editor={editor}
          selected={selected}
          variableCatalog={variableCatalog}
          disabled={disabled}
        />
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          disabled={disabled}
          aria-label={t("templates.editor.block.delete")}
          onClick={remove}
        >
          <Trash2Icon className="size-4" />
        </Button>
        <div className="flex-1" />
        {closeButton}
      </div>
    );
  }

  // Callout: a minimal bar with only the tone dropdown (plus deselect).
  if (kind === "callout") {
    return (
      <div
        role="toolbar"
        aria-label={t("templates.editor.block.options", {
          block: t("templates.blocks.callout"),
        })}
        className="flex shrink-0 items-center gap-1 border-border-1 border-b bg-surface px-3 py-1.5"
      >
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

  return (
    <div
      role="toolbar"
      aria-label={t("templates.editor.block.options", { block: label })}
      className="flex shrink-0 items-center gap-1 border-border-1 border-b bg-surface px-3 py-1.5"
    >
      <span className="min-w-0 flex-1 truncate font-medium text-sm text-text-1">
        {label}
      </span>
      {showConfigure ? (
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
