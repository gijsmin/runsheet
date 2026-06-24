import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react-dom";
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { isSafeHref } from "@runsheet/validation";
import { type Editor, useEditorState } from "@tiptap/react";
import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { normalizeLinkHref } from "../lib/safe-url";

type ReferenceRect = { getBoundingClientRect: () => DOMRect };

/**
 * Inline link editor as a Floating-UI bubble bar (not a popover form): appears
 * whenever the selection sits inside a link mark, or when the toolbar requests a
 * new link on a text selection. The bar edits the URL inline (safe-scheme
 * validated), opens the link, or removes it. Visibility is selection-driven, so
 * it never steals focus or flickers; Escape returns focus to the editor.
 */
export const LinkBubbleMenu = ({
  editor,
  createOpen,
  onCloseCreate,
  disabled,
}: {
  editor: Editor;
  /** Toolbar requested a new link on the current (non-empty) text selection. */
  createOpen: boolean;
  onCloseCreate: () => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);

  // Re-render only when the link state or selection changes (not on every
  // transaction). The active state, href, and anchor re-derive from these; the
  // `from`/`to` keys keep the Floating-UI reference in sync as the caret moves.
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

  const active = state.active;
  const open = active || createOpen;
  const currentHref = state.currentHref;

  let reference: Element | ReferenceRect | null = null;
  if (open) {
    if (active) {
      const { node } = editor.view.domAtPos(editor.state.selection.from);
      const element =
        node.nodeType === Node.TEXT_NODE
          ? node.parentElement
          : (node as Element | null);
      reference = element?.closest("a") ?? null;
    }
    if (!reference) {
      const { from, to } = editor.state.selection;
      const start = editor.view.coordsAtPos(from);
      const end = editor.view.coordsAtPos(to);
      const left = Math.min(start.left, end.left);
      const top = Math.min(start.top, end.top);
      reference = {
        getBoundingClientRect: () =>
          new DOMRect(
            left,
            top,
            Math.max(start.right, end.right) - left,
            Math.max(start.bottom, end.bottom) - top,
          ),
      };
    }
  }

  const { refs, floatingStyles } = useFloating({
    open,
    strategy: "fixed",
    placement: "bottom-start",
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
    elements: { reference },
  });

  // Reset the draft whenever the menu (re)opens or the active link changes.
  useEffect(() => {
    setDraft(null);
  }, [open, currentHref]);

  if (!open || !reference) return null;

  const value = draft ?? currentHref;

  const dismiss = () => {
    setDraft(null);
    if (createOpen) onCloseCreate();
  };

  const apply = () => {
    const next = normalizeLinkHref(value);
    if (next) {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: next })
        .run();
    } else {
      editor.chain().focus().run();
    }
    dismiss();
  };

  const remove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    dismiss();
  };

  return createPortal(
    <div
      ref={refs.setFloating}
      style={floatingStyles}
      role="toolbar"
      aria-label={t("templates.editor.link.menu")}
      className="z-50 overflow-hidden rounded-xl border-[0.5px] border-overlay-border bg-overlay text-popover-foreground shadow-overlay"
    >
      <div className="flex items-center gap-1 p-1.5">
        <Input
          autoFocus={createOpen && !active}
          size="sm"
          className="h-7 w-56"
          aria-label={t("templates.editor.link.url")}
          placeholder={t("templates.editor.toolbar.linkPlaceholder")}
          value={value}
          disabled={disabled}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            } else if (event.key === "Escape") {
              event.preventDefault();
              dismiss();
              editor.chain().focus().run();
            }
          }}
        />
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          disabled={disabled || !isSafeHref(currentHref)}
          aria-label={t("templates.editor.link.open")}
          onClick={() =>
            window.open(currentHref, "_blank", "noopener,noreferrer")
          }
        >
          <ExternalLinkIcon className="size-4" />
        </Button>
        {active ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={disabled}
            aria-label={t("templates.editor.link.remove")}
            onClick={remove}
          >
            <Trash2Icon className="size-4" />
          </Button>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};
