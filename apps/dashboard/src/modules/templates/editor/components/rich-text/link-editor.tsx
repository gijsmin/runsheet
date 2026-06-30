import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { normalizeLinkHref } from "../../lib/safe-url";

/**
 * The shared link form — a URL field plus Apply / Remove — used by both the
 * toolbar link button (apply to the current text selection) and the click-an-
 * existing-link editor. Applies over the full link mark range so editing or
 * removing affects the whole link, and normalizes the href (https / mailto /
 * tel / relative page path) so a valid existing link is never destroyed.
 */
export const LinkEditorForm = ({
  editor,
  initialHref,
  canRemove,
  onClose,
}: {
  editor: Editor;
  initialHref: string;
  canRemove: boolean;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const [href, setHref] = useState(initialHref);

  const apply = () => {
    const normalized = normalizeLinkHref(href);
    if (normalized) {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: normalized })
        .run();
    }
    onClose();
  };

  const remove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  };

  return (
    <div className="w-72 space-y-2 p-2">
      <Input
        // biome-ignore lint/a11y/noAutofocus: the popover opens on an explicit user action (toolbar click or clicking a link), so focusing the URL field is expected.
        autoFocus
        value={href}
        aria-label={t("templates.editor.link.url")}
        placeholder={t("templates.editor.toolbar.linkPlaceholder")}
        onChange={(event) => setHref(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        }}
      />
      <div className="flex justify-end gap-1">
        {canRemove ? (
          <Button type="button" size="sm" variant="ghost" onClick={remove}>
            {t("templates.editor.removeLink")}
          </Button>
        ) : null}
        <Button type="button" size="sm" onClick={apply}>
          {t("templates.editor.applyLink")}
        </Button>
      </div>
    </div>
  );
};
