import { useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import type { Editor } from "@tiptap/react";
import type { SelectedBlock } from "../core/editor-state";
import { liveBlockAttrs } from "../lib/editor-actions";

const TONES = ["info", "success", "warning", "danger"] as const;
const toneLabel = (tone: string): string =>
  tone.charAt(0).toUpperCase() + tone.slice(1);

/** Bare tone dropdown for a callout — the callout's only configuration, shown
 *  inline in the minimal contextual bar (no surrounding panel chrome). */
export const CalloutToneSelect = ({
  editor,
  selected,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const attrs = liveBlockAttrs(editor, selected.pos, selected.attrs);
  const tone =
    typeof attrs.tone === "string" && attrs.tone ? attrs.tone : "info";

  return (
    <Select
      value={tone}
      disabled={disabled}
      onValueChange={(value) => {
        if (!value) return;
        editor
          .chain()
          .focus()
          .updateAttributes("callout", { tone: value })
          .run();
      }}
    >
      <SelectTrigger
        size="sm"
        className="min-w-36"
        aria-label={t("templates.editor.blockConfig.tone")}
      >
        <SelectValue>{toneLabel(tone)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {TONES.map((value) => (
          <SelectItem key={value} value={value}>
            {toneLabel(value)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
