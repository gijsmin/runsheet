/**
 * Shared image attribute controls — compact, icon-first pieces used by both the
 * desktop image bubble ({@link ./image-bubble-content}) and the mobile image
 * Sheet (rendered by {@link ../../block-config-surface}). Each reads the live
 * node attrs (snapshot fallback for stories) and writes through the normal
 * `updateAttributes` flow, so the document is never reserialized and the
 * selection is preserved. All honour `disabled` (read-only).
 */
import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import {
  type ImageAlignment,
  type ImageWidthMode,
  imageAlignmentValues,
  imageWidthModeValues,
} from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ImageUpIcon,
  type LucideIcon,
} from "lucide-react";
import { type Ref, useRef, useState } from "react";
import type {
  SelectedBlock,
  TemplateUploadHandler,
} from "../../../core/editor-state";
import { liveBlockAttrs } from "../../../lib/editor-actions";
import { EDITOR_ICON_BUTTON_CLASS } from "../../../lib/editor-control-styles";
import { str } from "../../node-views/shared";

type ImageControlProps = {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
};

/** Fresh image attrs (live document, snapshot fallback) + an attr updater. */
const useImageControl = (editor: Editor, selected: SelectedBlock) => {
  const attrs = liveBlockAttrs(editor, selected.pos, selected.attrs);
  const update = (patch: Record<string, unknown>) =>
    editor.chain().focus().updateAttributes("image", patch).run();
  return { attrs, update };
};

const WIDTH_MODE_LABEL: Record<ImageWidthMode, TranslationKey> = {
  normal: "templates.editor.media.widthNormal",
  full: "templates.editor.media.widthFull",
  bleed: "templates.editor.media.widthBleed",
};

const ALIGNMENT_LABEL: Record<ImageAlignment, TranslationKey> = {
  left: "templates.editor.media.alignLeft",
  center: "templates.editor.media.alignCenter",
  right: "templates.editor.media.alignRight",
};

const ALIGNMENT_ICON: Record<ImageAlignment, LucideIcon> = {
  left: AlignLeftIcon,
  center: AlignCenterIcon,
  right: AlignRightIcon,
};

/**
 * Width-mode dropdown: Normal / Full width / Stretched. Uses the shared Select
 * (its trigger/items own the hover + focus animations); the value renders via a
 * label function since base-ui `SelectValue` otherwise shows the raw enum value.
 */
export const ImageWidthControl = ({
  editor,
  selected,
  disabled,
  className,
}: ImageControlProps & { className?: string }) => {
  const t = useTranslation();
  const { attrs, update } = useImageControl(editor, selected);
  const current = str(attrs.widthMode) || "normal";
  const options = imageWidthModeValues.map((value) => ({
    value,
    label: t(WIDTH_MODE_LABEL[value]),
  }));
  return (
    <Select
      value={current}
      disabled={disabled}
      onValueChange={(value) => update({ widthMode: value })}
    >
      <SelectTrigger
        size="sm"
        aria-label={t("templates.editor.media.widthLabel")}
        className={className}
      >
        <SelectValue>
          {(value) =>
            options.find((option) => option.value === value)?.label ?? value
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

/**
 * Alignment icon toggles. Disabled (not hidden) when width is full/bleed — those
 * modes span the width, so alignment doesn't apply; keeping the buttons visible
 * holds the bubble width stable and communicates the inapplicable state.
 */
export const ImageAlignControl = ({
  editor,
  selected,
  disabled,
}: ImageControlProps) => {
  const t = useTranslation();
  const { attrs, update } = useImageControl(editor, selected);
  const alignDisabled =
    disabled || (str(attrs.widthMode) || "normal") !== "normal";
  const current = str(attrs.alignment) || "center";
  return (
    <div
      role="group"
      aria-label={t("templates.editor.media.alignLabel")}
      className="flex items-center gap-0.5"
    >
      {imageAlignmentValues.map((value) => {
        const Icon = ALIGNMENT_ICON[value];
        const label = t(ALIGNMENT_LABEL[value]);
        const active = !alignDisabled && current === value;
        return (
          <Tooltip key={value}>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  className={EDITOR_ICON_BUTTON_CLASS}
                  aria-pressed={active}
                  aria-label={label}
                  disabled={alignDisabled}
                  onClick={() => update({ alignment: value })}
                >
                  <Icon className="size-4" />
                </Button>
              }
            />
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
};

/** Alt-text input. Renders the field only; the caller owns any visible label. */
export const ImageAltField = ({
  editor,
  selected,
  disabled,
  id,
  inputRef,
}: ImageControlProps & { id?: string; inputRef?: Ref<HTMLInputElement> }) => {
  const t = useTranslation();
  const { attrs, update } = useImageControl(editor, selected);
  return (
    <Input
      ref={inputRef}
      id={id}
      size="sm"
      aria-label={t("templates.editor.media.altLabel")}
      placeholder={t("templates.editor.media.altLabel")}
      value={str(attrs.alt)}
      disabled={disabled}
      onChange={(event) => update({ alt: event.target.value || null })}
    />
  );
};

/**
 * Replace the image's `fileId` via the existing upload handler. Reuses the
 * insert flow's storage path — no URL/storage key is ever persisted. `compact`
 * renders an icon button (desktop bubble); otherwise a labelled button with an
 * inline error (mobile Sheet).
 */
export const ImageReplaceButton = ({
  editor,
  disabled,
  uploadHandler,
  compact = false,
}: ImageControlProps & {
  uploadHandler: TemplateUploadHandler;
  compact?: boolean;
}) => {
  const t = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [errored, setErrored] = useState(false);
  const replaceLabel = t("templates.editor.media.replaceImage");

  const handle = async (file: File) => {
    setErrored(false);
    setBusy(true);
    try {
      const fileId = await uploadHandler(file);
      if (fileId) {
        editor.chain().focus().updateAttributes("image", { fileId }).run();
      } else {
        setErrored(true);
      }
    } catch {
      setErrored(true);
    } finally {
      setBusy(false);
    }
  };

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) void handle(file);
        event.target.value = "";
      }}
    />
  );

  if (compact) {
    const tooltipLabel = errored
      ? t("templates.editor.media.uploadError")
      : busy
        ? t("templates.editor.media.uploading")
        : replaceLabel;
    return (
      <>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                className={EDITOR_ICON_BUTTON_CLASS}
                aria-label={replaceLabel}
                aria-invalid={errored}
                disabled={disabled || busy}
                onClick={() => inputRef.current?.click()}
              >
                <ImageUpIcon className="size-4" />
              </Button>
            }
          />
          <TooltipContent>{tooltipLabel}</TooltipContent>
        </Tooltip>
        {fileInput}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-invalid={errored}
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
      >
        <ImageUpIcon className="size-4" data-icon="inline-start" />
        {busy ? t("templates.editor.media.uploading") : replaceLabel}
      </Button>
      {errored ? (
        <p role="alert" className="text-destructive text-xxs">
          {t("templates.editor.media.uploadError")}
        </p>
      ) : null}
      {fileInput}
    </div>
  );
};
