import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import type { Editor } from "@tiptap/react";
import { ArrowDownIcon, ArrowUpIcon, CopyIcon, TrashIcon } from "lucide-react";
import type { SelectedBlock } from "../core/editor-state";

const topLevelIndexAtPos = (editor: Editor, pos: number): number => {
  let found = -1;
  editor.state.doc.forEach((_node, offset, index) => {
    if (offset === pos) found = index;
  });
  return found;
};

/** Document position of the top-level block at `index` (null if out of range). */
const topLevelPosAtIndex = (editor: Editor, index: number): number | null => {
  let found: number | null = null;
  editor.state.doc.forEach((_node, offset, i) => {
    if (i === index) found = offset;
  });
  return found;
};

const IconAction = ({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          disabled={disabled ?? false}
          aria-label={label}
          onClick={onClick}
        >
          {children}
        </Button>
      }
    />
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

/** Move / duplicate / delete actions for the selected top-level block. */
export const SelectedBlockControls = ({
  editor,
  selected,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
}) => {
  const t = useTranslation();

  const moveBlock = (direction: -1 | 1) => {
    const index = topLevelIndexAtPos(editor, selected.pos);
    if (index < 0) return;
    const json = editor.getJSON();
    const content = [...(json.content ?? [])];
    const target = index + direction;
    if (target < 0 || target >= content.length) return;
    const moved = content[index];
    const swap = content[target];
    if (!moved || !swap) return;
    content[index] = swap;
    content[target] = moved;
    editor.commands.setContent({ ...json, content });
    // Re-select the moved block at its new index so the contextual popover/bar
    // follows it instead of detaching after the document is rebuilt.
    const newPos = topLevelPosAtIndex(editor, target);
    if (newPos !== null) editor.commands.setNodeSelection(newPos);
  };

  const duplicate = () => {
    const node = editor.state.doc.nodeAt(selected.pos);
    if (!node) return;
    // Insert the copy directly after the original and select it, so the
    // contextual UI moves to the freshly duplicated block.
    const copyPos = selected.pos + node.nodeSize;
    editor
      .chain()
      .focus()
      .insertContentAt(copyPos, node.toJSON())
      .setNodeSelection(copyPos)
      .run();
  };

  const remove = () => {
    // Deleting a node selection leaves a text cursor in a neighbouring block, so
    // the contextual UI closes (isConfigurableSelection is false for plain text)
    // rather than hopping to the next block.
    editor
      .chain()
      .focus()
      .setNodeSelection(selected.pos)
      .deleteSelection()
      .run();
  };

  return (
    <div className="flex items-center gap-0.5">
      <IconAction
        label={t("templates.editor.block.moveUp")}
        disabled={disabled}
        onClick={() => moveBlock(-1)}
      >
        <ArrowUpIcon className="size-3.5" />
      </IconAction>
      <IconAction
        label={t("templates.editor.block.moveDown")}
        disabled={disabled}
        onClick={() => moveBlock(1)}
      >
        <ArrowDownIcon className="size-3.5" />
      </IconAction>
      <IconAction
        label={t("templates.editor.block.duplicate")}
        disabled={disabled}
        onClick={duplicate}
      >
        <CopyIcon className="size-3.5" />
      </IconAction>
      <IconAction
        label={t("templates.editor.block.delete")}
        disabled={disabled}
        onClick={remove}
      >
        <TrashIcon className="size-3.5" />
      </IconAction>
    </div>
  );
};
