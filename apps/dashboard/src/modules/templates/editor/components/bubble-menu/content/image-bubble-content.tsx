/**
 * Image surface content — a compact, icon-first toolbar for the selected image:
 * width mode (Normal / Full width / Edge to edge), alignment, replace, an
 * expandable alt-text editor, and the shared move/duplicate/delete controls.
 * Hosted by NodeSurfaceBubble (desktop) inside EditorBubbleChrome; the mobile
 * equivalent is the image Sheet in block-config-surface. No large stacked form,
 * no BlockConfigPanel.
 */
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Separator } from "@runsheet/ui/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import type { Editor } from "@tiptap/react";
import { CaptionsIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type {
  SelectedBlock,
  TemplateUploadHandler,
} from "../../../core/editor-state";
import { EDITOR_ICON_BUTTON_CLASS } from "../../../lib/editor-control-styles";
import { SelectedBlockControls } from "../../selected-block-controls";
import {
  ImageAlignControl,
  ImageAltField,
  ImageReplaceButton,
  ImageWidthControl,
} from "./image-controls";

export type ImageBubbleContentProps = {
  editor: Editor;
  selected: SelectedBlock;
  uploadHandler: TemplateUploadHandler;
  disabled: boolean;
};

export const ImageBubbleContent = ({
  editor,
  selected,
  uploadHandler,
  disabled,
}: ImageBubbleContentProps) => {
  const t = useTranslation();
  const [altOpen, setAltOpen] = useState(false);
  const altInputRef = useRef<HTMLInputElement>(null);

  // Reset the inline alt editor when the selection moves to another image.
  useEffect(() => setAltOpen(false), [selected.pos]);

  // Focus the alt input when the inline editor expands.
  useEffect(() => {
    if (altOpen) altInputRef.current?.focus();
  }, [altOpen]);

  const closeAlt = () => {
    setAltOpen(false);
    editor.commands.focus();
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1 p-1.5">
        <ImageWidthControl
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
        <Separator orientation="vertical" className="mx-0.5 h-6" />
        <ImageAlignControl
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
        <Separator orientation="vertical" className="mx-0.5 h-6" />
        <ImageReplaceButton
          editor={editor}
          selected={selected}
          uploadHandler={uploadHandler}
          disabled={disabled}
          compact
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                className={EDITOR_ICON_BUTTON_CLASS}
                aria-pressed={altOpen}
                aria-expanded={altOpen}
                aria-label={t("templates.editor.media.editAlt")}
                disabled={disabled}
                onClick={() => setAltOpen((open) => !open)}
              >
                <CaptionsIcon className="size-4" />
              </Button>
            }
          />
          <TooltipContent>{t("templates.editor.media.editAlt")}</TooltipContent>
        </Tooltip>
        <Separator orientation="vertical" className="mx-0.5 h-6" />
        <SelectedBlockControls
          editor={editor}
          selected={selected}
          disabled={disabled}
          size="icon-sm"
        />
      </div>
      {altOpen ? (
        <div className="flex items-center gap-2 border-border-1 border-t p-2">
          <ImageAltField
            editor={editor}
            selected={selected}
            disabled={disabled}
            inputRef={altInputRef}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={closeAlt}
          >
            {t("templates.editor.block.done")}
          </Button>
        </div>
      ) : null}
    </div>
  );
};
