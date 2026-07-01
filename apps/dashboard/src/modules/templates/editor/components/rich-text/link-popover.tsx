import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import type { Editor } from "@tiptap/react";
import { LinkIcon } from "lucide-react";
import { useState } from "react";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";
import { getRichTextLinkButtonState } from "../../lib/inline-rich-text-toolbar";
import { LinkEditorForm } from "./link-editor";

export const LinkPopover = ({ editor }: { editor: Editor }) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const linkState = getRichTextLinkButtonState({
    active: editor.isActive("link"),
    selectionEmpty: editor.state.selection.empty,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className={EDITOR_ICON_BUTTON_CLASS}
            aria-label={t("templates.editor.toolbar.link")}
            aria-pressed={linkState.active}
            disabled={linkState.disabled}
            onMouseDown={(event) => event.preventDefault()}
          />
        }
      >
        <LinkIcon className="size-4" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="p-0"
        aria-label={t("templates.editor.link.menu")}
      >
        {open ? (
          <LinkEditorForm
            editor={editor}
            initialHref={
              linkState.active
                ? String(editor.getAttributes("link").href ?? "")
                : ""
            }
            canRemove={linkState.active}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
