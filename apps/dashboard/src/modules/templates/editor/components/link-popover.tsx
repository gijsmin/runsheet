import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import type { Editor } from "@tiptap/react";
import { LinkIcon } from "lucide-react";
import { useState } from "react";

export const LinkPopover = ({
  editor,
  active,
  disabled,
}: {
  editor: Editor;
  active: boolean;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");

  const onOpenChange = (next: boolean) => {
    if (next) {
      const current = editor.getAttributes("link").href;
      setHref(typeof current === "string" ? current : "");
    }
    setOpen(next);
  };

  const apply = () => {
    const url = href.trim();
    if (url) {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
    setOpen(false);
  };

  const remove = () => {
    editor.chain().focus().unsetLink().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            size="icon-sm"
            variant={active ? "secondary" : "ghost"}
            disabled={disabled}
            aria-label={t("templates.editor.toolbar.link")}
            aria-pressed={active}
          >
            <LinkIcon className="size-4" />
          </Button>
        }
      />
      <PopoverContent align="start" className="w-72">
        <div className="flex flex-col gap-2">
          <Input
            value={href}
            placeholder={t("templates.editor.toolbar.linkPlaceholder")}
            onChange={(event) => setHref(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                apply();
              }
            }}
          />
          <div className="flex items-center justify-between">
            <Button type="button" size="sm" variant="ghost" onClick={remove}>
              {t("templates.editor.toolbar.removeLink")}
            </Button>
            <Button type="button" size="sm" onClick={apply}>
              {t("templates.editor.toolbar.applyLink")}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
