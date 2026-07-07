import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Separator } from "@runsheet/ui/components/ui/separator";
import { cn } from "@runsheet/ui/lib/utils";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  BoldIcon,
  FileTextIcon,
  ImageIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  MessageSquareWarningIcon,
  MinusIcon,
  Sparkles,
  UnderlineIcon,
} from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";
import {
  calloutInsertContent,
  dividerInsertContent,
  fileDownloadInsertContent,
  getRichTextBlockType,
  INLINE_RICH_TEXT_CONTROLS,
  type InlineRichTextControlId,
  imageInsertContent,
  variableInsertContent,
} from "../../lib/inline-rich-text-toolbar";
import {
  TEMPLATE_FILE_DOWNLOAD_ACCEPT,
  TEMPLATE_IMAGE_ACCEPT,
} from "../../lib/template-media-upload";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";
import {
  CALLOUT_ICONS,
  CALLOUT_TONE_LABEL_KEYS,
  CALLOUT_TONES,
  calloutStyle,
  readCalloutTone,
} from "./callout-style";
import { LinkPopover } from "./link-popover";
import { RichTextToolbarButton } from "./toolbar-button";

const CONTROL_ICONS: Record<InlineRichTextControlId, LucideIcon> = {
  bold: BoldIcon,
  italic: ItalicIcon,
  underline: UnderlineIcon,
  bulletList: ListIcon,
  orderedList: ListOrderedIcon,
};

/**
 * The inline rich-text toolbar — rendered only while a section body is active
 * (there is no global toolbar). Bound to that section's editor instance.
 */
export const InlineRichTextToolbar = ({
  editor,
  variableCatalog,
  uploadHandler,
  docked = false,
}: {
  editor: Editor;
  variableCatalog: VariableScopeGroup[];
  /** Uploads a picked file and inserts an inline image; omitted ⇒ no image button. */
  uploadHandler?: TemplateUploadHandler | undefined;
  /** Full-width, square, horizontally-scrolling variant for the mobile dock. */
  docked?: boolean;
}) => {
  const t = useTranslation();
  const [variableOpen, setVariableOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !uploadHandler) return;
    void uploadHandler(file).then((uploaded) => {
      if (!uploaded) return;
      editor
        .chain()
        .focus()
        .insertContent(imageInsertContent(file.name, uploaded))
        .run();
    });
  };
  const onDownloadFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !uploadHandler) return;
    void uploadHandler(file).then((uploaded) => {
      if (!uploaded) return;
      editor
        .chain()
        .focus()
        .insertContent(fileDownloadInsertContent(file.name, uploaded))
        .run();
    });
  };
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      // getAttributes returns Record<string, any>; narrow href to a string here so
      // no `any` escapes into the toolbar.
      const linkHref = instance.getAttributes("link").href;
      return {
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        underline: instance.isActive("underline"),
        bulletList: instance.isActive("bulletList"),
        orderedList: instance.isActive("orderedList"),
        callout: instance.isActive("callout"),
        calloutTone:
          CALLOUT_TONES.find((tone) =>
            instance.isActive("callout", { tone }),
          ) ?? null,
        heading2: instance.isActive("heading", { level: 2 }),
        heading3: instance.isActive("heading", { level: 3 }),
        // Track link state + selection emptiness so the link button reacts to a
        // plain selection change (formatting flags alone don't cover it).
        linkActive: instance.isActive("link"),
        selectionEmpty: instance.state.selection.empty,
        linkHref: typeof linkHref === "string" ? linkHref : "",
      };
    },
  });

  const blockType = getRichTextBlockType(state);

  const onBlockTypeChange = (value: string | null) => {
    const chain = editor.chain().focus();
    if (value === "h2") chain.toggleHeading({ level: 2 }).run();
    else if (value === "h3") chain.toggleHeading({ level: 3 }).run();
    else chain.setParagraph().run();
  };
  const onInlineControl = (id: InlineRichTextControlId) => {
    const chain = editor.chain().focus();
    if (id === "bold") chain.toggleBold().run();
    else if (id === "italic") chain.toggleItalic().run();
    else if (id === "underline") chain.toggleUnderline().run();
    else if (id === "bulletList") chain.toggleBulletList().run();
    else chain.toggleOrderedList().run();
  };
  const onCallout = (tone: string) => {
    const next = readCalloutTone(tone);
    const chain = editor.chain().focus();
    if (editor.isActive("callout")) {
      chain.updateAttributes("callout", { tone: next }).run();
      return;
    }
    chain.insertContent(calloutInsertContent(next)).run();
  };
  const onDivider = () => {
    editor.chain().focus().insertContent(dividerInsertContent()).run();
  };
  const ActiveCalloutIcon = state.calloutTone
    ? CALLOUT_ICONS[state.calloutTone]
    : MessageSquareWarningIcon;

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 bg-background",
        docked
          ? "w-full flex-nowrap overflow-x-auto border-border-2 border-t px-2 py-1.5"
          : "flex-wrap rounded-md border border-border-2 p-1 shadow-sm",
      )}
    >
      <Select value={blockType} onValueChange={onBlockTypeChange}>
        <SelectTrigger
          size="sm"
          className="h-7 w-28 !bg-transparent !text-white [&_[data-slot=select-value]]:!text-white"
          aria-label={t("templates.editor.toolbar.paragraph")}
        >
          <SelectValue>
            {(value) =>
              value === "h2"
                ? t("templates.editor.toolbar.heading2")
                : value === "h3"
                  ? t("templates.editor.toolbar.heading3")
                  : t("templates.editor.toolbar.paragraph")
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="paragraph">
            {t("templates.editor.toolbar.paragraph")}
          </SelectItem>
          <SelectItem value="h2">
            {t("templates.editor.toolbar.heading2")}
          </SelectItem>
          <SelectItem value="h3">
            {t("templates.editor.toolbar.heading3")}
          </SelectItem>
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="mx-0.5 h-5" />

      {INLINE_RICH_TEXT_CONTROLS.map((control) => {
        const Icon = CONTROL_ICONS[control.id];
        return (
          <RichTextToolbarButton
            key={control.id}
            label={t(control.labelKey)}
            active={state[control.activeKey]}
            onClick={() => onInlineControl(control.id)}
          >
            <Icon className="size-4" />
          </RichTextToolbarButton>
        );
      })}

      <LinkPopover
        editor={editor}
        active={state.linkActive}
        empty={state.selectionEmpty}
        href={state.linkHref}
      />

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className={cn(EDITOR_ICON_BUTTON_CLASS, "h-7 gap-1 px-2")}
              aria-label={t("templates.editor.toolbar.alert")}
              aria-pressed={state.callout}
              onMouseDown={(event) => event.preventDefault()}
            />
          }
        >
          <ActiveCalloutIcon className="size-4" aria-hidden="true" />
          {t("templates.editor.toolbar.alert")}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          {CALLOUT_TONES.map((tone) => {
            const Icon = CALLOUT_ICONS[tone];
            const style = calloutStyle(tone);
            return (
              <DropdownMenuItem
                key={tone}
                onClick={() => onCallout(tone)}
                className={
                  state.calloutTone === tone ? "bg-overlay-item-hover" : ""
                }
              >
                <Icon
                  className="size-4"
                  style={{ color: style.color }}
                  aria-hidden="true"
                />
                {t(CALLOUT_TONE_LABEL_KEYS[tone])}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <RichTextToolbarButton
        label={t("templates.editor.toolbar.line")}
        onClick={onDivider}
      >
        <MinusIcon className="size-4" />
      </RichTextToolbarButton>

      {uploadHandler ? (
        <>
          <RichTextToolbarButton
            label={t("templates.editor.toolbar.image")}
            onClick={() => imageInputRef.current?.click()}
          >
            <ImageIcon className="size-4" />
          </RichTextToolbarButton>
          <RichTextToolbarButton
            label={t("templates.editor.toolbar.file")}
            onClick={() => fileInputRef.current?.click()}
          >
            <FileTextIcon className="size-4" />
          </RichTextToolbarButton>
        </>
      ) : null}

      <Separator orientation="vertical" className="mx-0.5 h-5" />

      <Popover open={variableOpen} onOpenChange={setVariableOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className={cn(EDITOR_ICON_BUTTON_CLASS, "h-7 gap-1 px-2")}
              onMouseDown={(event) => event.preventDefault()}
            />
          }
        >
          <Sparkles className="size-4" />
          {t("templates.actions.variable")}
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-80 p-0"
          aria-label={t("templates.editor.variablePicker.title")}
        >
          <VariablePicker
            variableCatalog={variableCatalog}
            onSelect={(entry) =>
              editor
                .chain()
                .focus()
                .insertContent(variableInsertContent(entry))
                .run()
            }
            onClose={() => setVariableOpen(false)}
          />
        </PopoverContent>
      </Popover>
      {uploadHandler ? (
        <>
          <input
            ref={imageInputRef}
            type="file"
            accept={TEMPLATE_IMAGE_ACCEPT}
            className="hidden"
            onChange={onImageFile}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept={TEMPLATE_FILE_DOWNLOAD_ACCEPT}
            className="hidden"
            onChange={onDownloadFile}
          />
        </>
      ) : null}
    </div>
  );
};
