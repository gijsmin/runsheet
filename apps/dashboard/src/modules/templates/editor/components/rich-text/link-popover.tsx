import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import type { Editor } from "@tiptap/react";
import { LinkIcon } from "lucide-react";
import { useRef, useState } from "react";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";
import { LinkEditorForm, type LinkMode } from "./link-editor";

export const LinkPopover = ({
  editor,
  active,
  empty,
  href,
}: {
  editor: Editor;
  active: boolean;
  empty: boolean;
  href: string;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const selectionRef = useRef<{ from: number; to: number } | null>(null);
  const mode: LinkMode = active ? "update" : empty ? "insert" : "create";

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          const { from, to } = editor.state.selection;
          selectionRef.current = { from, to };
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className={EDITOR_ICON_BUTTON_CLASS}
            aria-label={t("templates.editor.toolbar.link")}
            aria-pressed={active}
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
            mode={mode}
            selection={selectionRef.current}
            initialHref={active ? href : ""}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
