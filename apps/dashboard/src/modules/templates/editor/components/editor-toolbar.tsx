import { type TranslationKey, useTranslation } from "@runsheet/i18n";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  BoldIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MonitorIcon,
  RedoIcon,
  SmartphoneIcon,
  SparklesIcon,
  TabletIcon,
  UnderlineIcon,
  UndoIcon,
  VariableIcon,
} from "lucide-react";
import { useState } from "react";
import type { TemplateUploadHandler } from "../core/editor-state";
import { EDITOR_ICON_BUTTON_CLASS } from "../lib/editor-control-styles";
import type { PreviewDevice } from "../lib/preview-width";
import type { BlockPresentation } from "../registries/template-block-registry";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import { InsertMenu } from "./insert-menu";
import { VariablePicker } from "./variable-picker";

type ToolbarProps = {
  editor: Editor;
  variableCatalog: VariableScopeGroup[];
  blockRegistry: BlockPresentation[];
  uploadHandler: TemplateUploadHandler;
  disabled: boolean;
  device: PreviewDevice;
  onDeviceChange: (device: PreviewDevice) => void;
  /** Open the link bubble in "create" mode for the current text selection. */
  onCreateLink: () => void;
};

const BLOCK_TYPE_VALUES = ["paragraph", "h2", "h3"] as const;
type BlockTypeValue = (typeof BLOCK_TYPE_VALUES)[number];

// Re-exported for back-compat: the canonical definition lives in the neutral
// `preview-width` lib so width helpers can share it without importing the toolbar.
export type { PreviewDevice };

const DEVICE_ICON: Record<PreviewDevice, typeof MonitorIcon> = {
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
  desktop: MonitorIcon,
};

const DEVICE_LABEL_KEY: Record<PreviewDevice, TranslationKey> = {
  mobile: "templates.editor.devicePreview.mobile",
  tablet: "templates.editor.devicePreview.tablet",
  desktop: "templates.editor.devicePreview.desktop",
};

const ToolbarButton = ({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <Tooltip>
    <TooltipTrigger
      render={
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className={EDITOR_ICON_BUTTON_CLASS}
          disabled={disabled}
          aria-label={label}
          aria-pressed={active ?? false}
          onClick={onClick}
        >
          {children}
        </Button>
      }
    />
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

export const EditorToolbar = ({
  editor,
  variableCatalog,
  blockRegistry,
  uploadHandler,
  disabled,
  device,
  onDeviceChange,
  onCreateLink,
}: ToolbarProps) => {
  const t = useTranslation();
  const [insertOpen, setInsertOpen] = useState(false);
  const [variableOpen, setVariableOpen] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance.isActive("bold"),
      italic: instance.isActive("italic"),
      underline: instance.isActive("underline"),
      bulletList: instance.isActive("bulletList"),
      orderedList: instance.isActive("orderedList"),
      link: instance.isActive("link"),
      selectionEmpty: instance.state.selection.empty,
      heading2: instance.isActive("heading", { level: 2 }),
      heading3: instance.isActive("heading", { level: 3 }),
      canUndo: instance.can().undo(),
      canRedo: instance.can().redo(),
    }),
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
    <div className="flex flex-wrap items-center gap-1 border-border-1 border-b bg-surface px-2 py-1.5">
      <Select
        value={blockType}
        onValueChange={onBlockTypeChange}
        disabled={disabled}
      >
        <SelectTrigger
          size="sm"
          className="w-36"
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

      <Separator orientation="vertical" className="mx-1 h-5" />

      <ToolbarButton
        label={t("templates.editor.toolbar.bold")}
        active={state.bold}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <BoldIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.italic")}
        active={state.italic}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <ItalicIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.underline")}
        active={state.underline}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.bulletList")}
        active={state.bulletList}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <ListIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.orderedList")}
        active={state.orderedList}
        disabled={disabled}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrderedIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={t("templates.editor.toolbar.link")}
        active={state.link}
        disabled={disabled || (!state.link && state.selectionEmpty)}
        onClick={onCreateLink}
      >
        <LinkIcon className="size-4" />
      </ToolbarButton>

      <Separator orientation="vertical" className="mx-1 h-5" />

      <Popover open={insertOpen} onOpenChange={setInsertOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              className="border-brand/30 bg-brand-soft text-brand-soft-fg hover:bg-brand-soft hover:text-brand-soft-fg"
            >
              <SparklesIcon className="size-4" data-icon="inline-start" />
              {t("templates.actions.insert")}
              <kbd className="ml-1 rounded border border-brand/30 bg-surface/70 px-1 font-mono text-[10px] text-brand-soft-fg">
                /
              </kbd>
            </Button>
          }
        />
        <PopoverContent align="start" className="w-72 p-0">
          <InsertMenu
            editor={editor}
            blockRegistry={blockRegistry}
            uploadHandler={uploadHandler}
            onClose={() => setInsertOpen(false)}
          />
        </PopoverContent>
      </Popover>

      <Popover open={variableOpen} onOpenChange={setVariableOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
            >
              <VariableIcon className="size-4" data-icon="inline-start" />
              {t("templates.actions.variable")}
            </Button>
          }
        />
        <PopoverContent align="start" className="w-80 p-0">
          <VariablePicker
            editor={editor}
            variableCatalog={variableCatalog}
            onClose={() => setVariableOpen(false)}
          />
        </PopoverContent>
      </Popover>

      <div className="ml-auto flex items-center gap-1">
        <ToolbarButton
          label={t("templates.editor.toolbar.undo")}
          disabled={disabled || !state.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <UndoIcon className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t("templates.editor.toolbar.redo")}
          disabled={disabled || !state.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <RedoIcon className="size-4" />
        </ToolbarButton>
        <Separator
          orientation="vertical"
          className="mx-1 hidden h-8 md:block"
        />
        <div className="hidden items-center gap-0.5 rounded-md border border-border-2 bg-surface-2 p-0.5 md:flex">
          {(["mobile", "tablet", "desktop"] as const).map((d) => {
            const Icon = DEVICE_ICON[d];
            return (
              <Tooltip key={d}>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      className={EDITOR_ICON_BUTTON_CLASS}
                      aria-label={t(DEVICE_LABEL_KEY[d])}
                      aria-pressed={device === d}
                      onClick={() => onDeviceChange(d)}
                    >
                      <Icon className="size-4" />
                    </Button>
                  }
                />
                <TooltipContent>{t(DEVICE_LABEL_KEY[d])}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </div>
  );
};
