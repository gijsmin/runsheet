import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { normalizeLinkHref } from "../../lib/safe-url";

/** What the form does on Apply, chosen from the selection when it opened:
 *  - `create`: wrap the selected text in a link
 *  - `update`: edit (or remove) the link the caret sits in
 *  - `insert`: no selection — drop the URL in as its own linked text */
export type LinkMode = "create" | "update" | "insert";

type StoredSelection = { from: number; to: number } | null;

/**
 * The shared link form — a URL field plus Apply / Remove — used by both the
 * toolbar link button and the click-an-existing-link editor. It restores the
 * selection captured when it opened (focusing the URL input drops the editor's
 * focus), then runs one command per `mode`. Applies over the full link mark
 * range so editing/removing affects the whole link, normalizes the href
 * (https / mailto / tel / relative page path), and gates Apply on a valid href
 * so a broken link is never created.
 */
export const LinkEditorForm = ({
  editor,
  mode,
  selection,
  initialHref,
  onClose,
}: {
  editor: Editor;
  mode: LinkMode;
  /** Selection snapshot from when the popover opened; restored before commands. */
  selection: StoredSelection;
  initialHref: string;
  onClose: () => void;
}) => {
  const t = useTranslation();
  const [href, setHref] = useState(initialHref);
  const normalized = normalizeLinkHref(href);

  const apply = () => {
    if (!normalized) return;
    const chain = editor.chain().focus();
    if (selection) chain.setTextSelection(selection);
    if (mode === "insert") {
      // Insert the URL as its own linked text, then clear the stored link mark so
      // whatever the user types next is not swept into the link.
      chain
        .insertContent({
          type: "text",
          text: normalized,
          marks: [{ type: "link", attrs: { href: normalized } }],
        })
        .unsetMark("link");
    } else if (mode === "update") {
      chain.extendMarkRange("link").setLink({ href: normalized });
    } else {
      chain.setLink({ href: normalized });
    }
    chain.run();
    onClose();
  };

  const remove = () => {
    const chain = editor.chain().focus();
    if (selection) chain.setTextSelection(selection);
    chain.extendMarkRange("link").unsetLink().run();
    onClose();
  };

  return (
    <div className="w-72 space-y-2 p-2">
      <Input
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
        {mode === "update" ? (
          <Button type="button" size="sm" variant="ghost" onClick={remove}>
            {t("templates.editor.removeLink")}
          </Button>
        ) : null}
        <Button type="button" size="sm" disabled={!normalized} onClick={apply}>
          {t("templates.editor.applyLink")}
        </Button>
      </div>
    </div>
  );
};
