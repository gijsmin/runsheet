import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import { Fragment } from "@tiptap/pm/model";
import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  MoreHorizontalIcon,
  TrashIcon,
} from "lucide-react";
import type { SelectedBlock } from "../core/editor-state";
import { editorBlockCapabilities } from "../lib/block-capabilities";
import { EDITOR_ICON_BUTTON_CLASS } from "../lib/editor-control-styles";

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

type ControlSize = "icon-xs" | "icon-sm";

const IconAction = ({
  label,
  disabled,
  onClick,
  size,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  size: ControlSize;
  children: React.ReactNode;
}) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          type="button"
          size={size}
          variant="ghost"
          className={EDITOR_ICON_BUTTON_CLASS}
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
  size = "icon-xs",
}: {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
  /** Icon-button size — bump for the larger image bubble; defaults compact. */
  size?: ControlSize;
}) => {
  const t = useTranslation();
  const iconClass = size === "icon-sm" ? "size-4" : "size-3.5";

  // System/hybrid blocks are protected: not removable or duplicatable. The
  // backend (validateAgainstTemplateDefinition) enforces this on save; here we
  // disable the affordances so the user can't try. Unknown kinds → unrestricted.
  const caps = editorBlockCapabilities(selected.kind);
  const canDelete = caps?.removable ?? true;
  const canDuplicate = caps?.duplicateable ?? true;

  // Swap the selected block with its neighbour via a single ProseMirror
  // transaction (replace the two-node range with the nodes reversed) — no
  // `setContent`, so the document is not reserialized. Re-select the moved block
  // at its new position so the contextual popover/bar follows it. Editor state is
  // read only here (in the handler), never at render, so mock-editor stories that
  // render the controls without a live `editor.state` stay safe.
  const moveBlock = (direction: -1 | 1) => {
    const { doc } = editor.state;
    const index = topLevelIndexAtPos(editor, selected.pos);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= doc.childCount) return;
    const firstIndex = Math.min(index, target);
    const firstPos = topLevelPosAtIndex(editor, firstIndex);
    if (firstPos === null) return;
    const first = doc.child(firstIndex);
    const second = doc.child(firstIndex + 1);
    const tr = editor.state.tr.replaceWith(
      firstPos,
      firstPos + first.nodeSize + second.nodeSize,
      Fragment.fromArray([second, first]),
    );
    const movedPos = direction === -1 ? firstPos : firstPos + second.nodeSize;
    tr.setSelection(NodeSelection.create(tr.doc, movedPos));
    editor.view.dispatch(tr.scrollIntoView());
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
      {/* Reorder lives in an accessible menu — the keyboard/AT path now that the
          drag handle (pointer-only) is the primary reorder affordance. */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size={size}
              variant="ghost"
              className={EDITOR_ICON_BUTTON_CLASS}
              disabled={disabled}
              aria-label={t("templates.editor.block.moreActions")}
            >
              <MoreHorizontalIcon className={iconClass} />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={disabled} onClick={() => moveBlock(-1)}>
            <ArrowUpIcon />
            {t("templates.editor.block.moveUp")}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={disabled} onClick={() => moveBlock(1)}>
            <ArrowDownIcon />
            {t("templates.editor.block.moveDown")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <IconAction
        label={t("templates.editor.block.duplicate")}
        disabled={disabled || !canDuplicate}
        onClick={duplicate}
        size={size}
      >
        <CopyIcon className={iconClass} />
      </IconAction>
      <IconAction
        label={
          canDelete
            ? t("templates.editor.block.delete")
            : t("templates.editor.block.deleteProtected")
        }
        disabled={disabled || !canDelete}
        onClick={remove}
        size={size}
      >
        <TrashIcon className={iconClass} />
      </IconAction>
    </div>
  );
};
