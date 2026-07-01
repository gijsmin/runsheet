import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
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
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  Sparkles,
  UnderlineIcon,
} from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";
import { LinkEditorForm, type LinkMode } from "./link-editor";

const BLOCK_TYPES = ["paragraph", "h2", "h3"] as const;
type BlockTypeValue = (typeof BLOCK_TYPES)[number];

const ToolbarButton = ({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <Button
    type="button"
    size="icon-sm"
    variant="ghost"
    className={EDITOR_ICON_BUTTON_CLASS}
    aria-label={label}
    aria-pressed={active ?? false}
    disabled={disabled}
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {children}
  </Button>
);

const LinkPopover = ({
  editor,
  active,
  empty,
  href,
}: {
  editor: Editor;
  /** Reactive (from the toolbar's `useEditorState`) — cursor is inside a link. */
  active: boolean;
  /** Reactive — the current selection is empty (a bare caret). */
  empty: boolean;
  /** Reactive — the active link's href, so the form prefills without a stale read. */
  href: string;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const selectionRef = useRef<{ from: number; to: number } | null>(null);
  // Pick the command shape from the selection at open time: on a link ⇒ edit it,
  // empty caret ⇒ insert the URL as text, otherwise ⇒ link the selected text.
  const mode: LinkMode = active ? "update" : empty ? "insert" : "create";

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Snapshot the live selection the instant the popover opens (the trigger's
        // mousedown-preventDefault keeps it intact); the URL input steals focus
        // next, so the form restores from this before running any link command.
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

  const onImageFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !uploadHandler) return;
    void uploadHandler(file).then((uploaded) => {
      if (!uploaded) return;
      editor
        .chain()
        .focus()
        .insertContent({
          type: "image",
          attrs: {
            fileId: uploaded.id,
            filename: file.name,
            previewUrl: typeof uploaded.url === "string" ? uploaded.url : null,
          },
        })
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

  const blockType: BlockTypeValue = state.heading2
    ? "h2"
    : state.heading3
      ? "h3"
      : "paragraph";

  const onBlockTypeChange = (value: string | null) => {
    const chain = editor.chain().focus();
    if (value === "h2") chain.toggleHeading({ level: 2 }).run();
    else if (value === "h3") chain.toggleHeading({ level: 3 }).run();
    else chain.setParagraph().run();
  };

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 bg-surface",
        docked
          ? "w-full flex-nowrap overflow-x-auto border-border-2 border-t px-2 py-1.5"
          : "flex-wrap rounded-md border border-border-2 p-1 shadow-sm",
      )}
    >
      <Select value={blockType} onValueChange={onBlockTypeChange}>
        <SelectTrigger
          size="sm"
          className="h-7 w-28 text-foreground"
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

      <ToolbarButton
        label={t("templates.editor.toolbar.bold")}
        active={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <BoldIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.italic")}
        active={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <ItalicIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.underline")}
        active={state.underline}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.bulletList")}
        active={state.bulletList}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <ListIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.orderedList")}
        active={state.orderedList}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrderedIcon className="size-4" />
      </ToolbarButton>

      <LinkPopover
        editor={editor}
        active={state.linkActive}
        empty={state.selectionEmpty}
        href={state.linkHref}
      />

      {uploadHandler ? (
        <ToolbarButton
          label={t("templates.editor.toolbar.image")}
          onClick={() => imageInputRef.current?.click()}
        >
          <ImageIcon className="size-4" />
        </ToolbarButton>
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
                .insertContent({
                  type: "variable",
                  attrs: { scope: entry.scope, key: entry.key },
                })
                .run()
            }
            onClose={() => setVariableOpen(false)}
          />
        </PopoverContent>
      </Popover>
      {uploadHandler ? (
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onImageFile}
        />
      ) : null}
    </div>
  );
};
