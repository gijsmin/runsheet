/**
 * Mobile link surface — a bottom Sheet (not a floating bubble). Reuses the
 * shared {@link LinkBubbleContent} so desktop and mobile share the same fields
 * and actions, and adds tappable Apply/Cancel in the footer. Opens on the
 * create-link flow or when a link becomes active (tap into a link); dismissable;
 * `finalFocus` returns focus to the editor on close.
 */
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { isSafeHref } from "@runsheet/validation";
import { type Editor, useEditorState } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { normalizeLinkHref } from "../../../lib/safe-url";
import { LinkBubbleContent } from "../content/link-bubble-content";

export type LinkEditSheetProps = {
  editor: Editor;
  /** The toolbar requested a new link on the current text selection. */
  createOpen: boolean;
  onCloseCreate: () => void;
  disabled: boolean;
};

export const LinkEditSheet = ({
  editor,
  createOpen,
  onCloseCreate,
  disabled,
}: LinkEditSheetProps) => {
  const t = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const prevActiveRef = useRef(false);
  const rangeRef = useRef<{ from: number; to: number }>({ from: 0, to: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      active: instance.isActive("link"),
      currentHref: instance.isActive("link")
        ? String(instance.getAttributes("link").href ?? "")
        : "",
      from: instance.state.selection.from,
      to: instance.state.selection.to,
    }),
  });

  useEffect(() => {
    rangeRef.current = { from: state.from, to: state.to };
  }, [state.from, state.to]);

  // Open on the create flow, or when a link becomes active (tap into a link).
  useEffect(() => {
    if (createOpen) setOpen(true);
  }, [createOpen]);
  useEffect(() => {
    if (state.active && !prevActiveRef.current) setOpen(true);
    prevActiveRef.current = state.active;
  }, [state.active]);

  // Reset the draft each time the sheet opens or the active link changes.
  useEffect(() => {
    if (open) setDraft(null);
  }, [open, state.currentHref]);

  // Focus the URL field when the sheet opens.
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const value = draft ?? state.currentHref;
  const trimmed = value.trim();
  const isValid = trimmed === "" || normalizeLinkHref(value) !== null;

  const close = () => {
    setOpen(false);
    setDraft(null);
    if (createOpen) onCloseCreate();
  };

  const apply = () => {
    const next = normalizeLinkHref(value);
    if (!next) return;
    // Apply to the stored range (DOM focus is in the sheet, not the editor).
    editor
      .chain()
      .setTextSelection(rangeRef.current)
      .extendMarkRange("link")
      .setLink({ href: next })
      .run();
    close();
  };

  const remove = () => {
    editor
      .chain()
      .setTextSelection(rangeRef.current)
      .extendMarkRange("link")
      .unsetLink()
      .run();
    close();
  };

  const openLink = () => {
    // Re-check safety at the action layer, not just via the disabled Open button.
    if (isSafeHref(state.currentHref)) {
      window.open(state.currentHref, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <SheetContent
        side="bottom"
        finalFocus={() => editor.view.dom as HTMLElement}
        className="flex flex-col gap-0 rounded-t-2xl p-0 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="shrink-0 gap-1 border-border-1 border-b px-4 pt-4 pb-3">
          <SheetTitle>{t("templates.editor.link.menu")}</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <LinkBubbleContent
            variant="sheet"
            inputRef={inputRef}
            value={value}
            isValid={isValid}
            isCreateMode={!state.active}
            canOpen={isSafeHref(state.currentHref)}
            disabled={disabled}
            onChange={setDraft}
            onApply={apply}
            onRemove={remove}
            onOpen={openLink}
            onCancel={close}
          />
        </div>
        <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-border-1 border-t px-4 py-3">
          <Button type="button" size="sm" variant="outline" onClick={close}>
            {t("templates.actions.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={disabled || !isValid || trimmed === ""}
            onClick={apply}
          >
            {t("templates.editor.link.apply")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
