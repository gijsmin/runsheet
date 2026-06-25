/**
 * Variable token surface content — the compact inline-atom bar: change the
 * variable (VariableSelect) and delete it. Its host (NodeSurfaceBubble, anchored
 * to the pill via `resolveVariableAnchor`) supplies the chrome and positioning.
 * Extracted from BlockBubbleContent so the variable surface is its own thing.
 */
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import type { Editor } from "@tiptap/react";
import { Trash2Icon } from "lucide-react";
import type { SelectedBlock } from "../../../core/editor-state";
import { deleteVariableToken } from "../../../lib/editor-actions";
import { EDITOR_ICON_BUTTON_CLASS } from "../../../lib/editor-control-styles";
import type { VariableScopeGroup } from "../../../registries/template-variable-catalog";
import { VariableSelect } from "../../variable-select";

export type VariableBubbleContentProps = {
  editor: Editor;
  selected: SelectedBlock;
  variableCatalog: VariableScopeGroup[];
  disabled: boolean;
};

export const VariableBubbleContent = ({
  editor,
  selected,
  variableCatalog,
  disabled,
}: VariableBubbleContentProps) => {
  const t = useTranslation();
  return (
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
        className={EDITOR_ICON_BUTTON_CLASS}
        disabled={disabled}
        aria-label={t("templates.editor.block.delete")}
        onClick={() => deleteVariableToken(editor, selected.pos)}
      >
        <Trash2Icon className="size-3.5" />
      </Button>
    </div>
  );
};
