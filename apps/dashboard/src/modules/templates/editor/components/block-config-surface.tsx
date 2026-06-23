import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import type { SelectedBlock } from "../core/editor-state";
import { isComplexBlock } from "../lib/block-classification";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import { BlockConfigPanel } from "./block-config-panel";

/**
 * Full block configuration surface for complex (render-time) blocks: a centered
 * Dialog on desktop, a bottom Sheet on mobile. Both share the same
 * {@link BlockConfigPanel} form and copy. Edits apply live (no Cancel rollback —
 * the editor's own undo history is the safety net); "Done" simply closes.
 * Focus is trapped while open and returns to the editor on close.
 */
export const BlockConfigSurface = ({
  editor,
  selected,
  conditionCatalog = [],
  open,
  onOpenChange,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  /** Resolved visibility-rule catalog (empty in isolated stories). */
  conditionCatalog?: ConditionSourceGroup[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const { kind } = selected;
  const label = t(`templates.blocks.${kind}` as TranslationKey);
  const title = t("templates.editor.block.configureTitle", { block: label });
  const description =
    kind === "attendee_table"
      ? t("templates.editor.blockConfig.attendeeTableDescription")
      : kind === "conditional_content"
        ? t("templates.conditions.surfaceDescription")
        : isComplexBlock(kind)
          ? t("templates.editor.blockConfig.dynamicDescription")
          : null;
  const returnFocus = () => editor.view.dom as HTMLElement;

  const body: ReactNode = (
    <BlockConfigPanel
      editor={editor}
      selected={selected}
      conditionCatalog={conditionCatalog}
      disabled={disabled}
    />
  );
  const doneButton = (
    <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
      {t("templates.editor.block.done")}
    </Button>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          finalFocus={returnFocus}
          className="flex h-[82svh] flex-col gap-0 rounded-t-2xl p-0"
        >
          <SheetHeader className="shrink-0 gap-1 border-border-1 border-b px-4 pt-4 pb-3">
            <SheetTitle>{title}</SheetTitle>
            {description ? (
              <SheetDescription>{description}</SheetDescription>
            ) : null}
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {body}
          </div>
          <SheetFooter className="shrink-0 flex-row justify-end border-border-1 border-t px-4 py-3">
            {doneButton}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        finalFocus={returnFocus}
        className="gap-0 overflow-hidden p-0 sm:max-w-md"
      >
        <DialogHeader className="gap-1 border-border-1 border-b px-4 pt-4 pb-3">
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <div className="max-h-[min(60svh,32rem)] overflow-y-auto overscroll-contain">
          {body}
        </div>
        <DialogFooter className="border-border-1 border-t px-4 py-3">
          {doneButton}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
