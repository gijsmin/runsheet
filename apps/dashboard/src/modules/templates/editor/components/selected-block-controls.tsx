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
  };

  const duplicate = () => {
    const node = editor.state.doc.nodeAt(selected.pos);
    if (!node) return;
    editor
      .chain()
      .focus()
      .insertContentAt(selected.pos + node.nodeSize, node.toJSON())
      .run();
  };

  const remove = () => {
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
