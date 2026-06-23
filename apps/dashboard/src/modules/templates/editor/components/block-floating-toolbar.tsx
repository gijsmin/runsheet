import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react-dom";
import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { TemplateType } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { SettingsIcon, SparklesIcon, Trash2Icon } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { SelectedBlock } from "../core/editor-state";
import {
  hasInlineConfigFields,
  isComplexBlock,
} from "../lib/block-classification";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import { BlockConfigPanel } from "./block-config-panel";
import { CalloutToneSelect } from "./callout-tone-select";
import { SelectedBlockControls } from "./selected-block-controls";
import { VariableSelect } from "./variable-select";

/**
 * Contextual floating toolbar (desktop), positioned with Floating UI against the
 * selected block/variable's DOM node. Visibility is driven entirely by the
 * editor selection (the parent) — it adds no focus or outside-press dismissal,
 * so opening it never steals focus and it does not flicker closed. Escape closes
 * and returns focus to the editor.
 */
export const BlockFloatingToolbar = ({
  editor,
  selected,
  templateType,
  open,
  anchor,
  variableCatalog,
  onDismiss,
  onConfigure,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  templateType: TemplateType;
  open: boolean;
  /** Resolves the anchor element for the current selection (null if gone). */
  anchor: () => Element | null;
  variableCatalog: VariableScopeGroup[];
  /** Called when the toolbar should close; `reason` is the close reason. */
  onDismiss: (reason?: string) => void;
  /** Open the full configuration surface for a complex block. */
  onConfigure: () => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const reference = anchor();
  const { refs, floatingStyles } = useFloating({
    open,
    strategy: "fixed",
    placement: "top-start",
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
    elements: { reference },
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss("escape-key");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onDismiss]);

  if (!open || !reference) return null;

  const { kind } = selected;

  const shell = (children: React.ReactNode, ariaLabel: string) =>
    createPortal(
      <div
        ref={refs.setFloating}
        style={floatingStyles}
        role="toolbar"
        aria-label={ariaLabel}
        className="z-50 overflow-hidden rounded-xl border-[0.5px] border-overlay-border bg-overlay text-popover-foreground shadow-overlay"
      >
        {children}
      </div>,
      document.body,
    );

  // Inline variable token: a compact bar with a change-combobox and delete.
  if (kind === "variable") {
    const remove = () =>
      editor
        .chain()
        .focus()
        .setNodeSelection(selected.pos)
        .deleteSelection()
        .run();
    return shell(
      <div className="flex items-center gap-1 p-1.5">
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
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>,
      t("templates.editor.block.options", {
        block: t("templates.actions.variable"),
      }),
    );
  }

  // Callout: a minimal bar with only the tone dropdown — no header or actions.
  if (kind === "callout") {
    return shell(
      <div className="p-1.5">
        <CalloutToneSelect
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
      </div>,
      t("templates.editor.block.options", {
        block: t("templates.blocks.callout"),
      }),
    );
  }

  const label = t(`templates.blocks.${kind}` as TranslationKey);
  const complex = isComplexBlock(kind);
  const hasInlineFields = hasInlineConfigFields(kind);

  return shell(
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
    </div>,
    t("templates.editor.block.options", { block: label }),
  );
};
