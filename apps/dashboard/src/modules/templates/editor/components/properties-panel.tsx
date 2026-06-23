import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@runsheet/ui/components/ui/tabs";
import { motion } from "@runsheet/ui/motion/react";
import type {
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon,
  SquareIcon,
  TableIcon,
  XIcon,
} from "lucide-react";
import type { SelectedBlock } from "../core/editor-state";
import { BlockConfigPanel } from "./block-config-panel";
import { SelectedBlockControls } from "./selected-block-controls";
import { TemplateStylesForm } from "./template-styles-form";

/** Blocks whose rows/values resolve at view time (placeholders in the editor). */
const DYNAMIC_BLOCK_KINDS = new Set([
  "attendee_table",
  "credential_summary",
  "assigned_items",
  "confirmation_details",
  "order_summary",
  "order_items_table",
  "order_deadline",
  "partner_instructions",
  "deadline_notice",
  "qr_code",
  "payment_summary",
  "calendar_invite",
  "conditional_content",
]);

const SelectedBlockHeader = ({
  editor,
  selected,
  disabled,
  onBack,
}: {
  editor: Editor;
  selected: SelectedBlock;
  disabled: boolean;
  onBack: () => void;
}) => {
  const t = useTranslation();
  const label = t(`templates.blocks.${selected.kind}` as TranslationKey);
  const isDynamic = DYNAMIC_BLOCK_KINDS.has(selected.kind);
  const Icon =
    selected.kind === "attendee_table"
      ? TableIcon
      : isDynamic
        ? SparklesIcon
        : SquareIcon;

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 border-border-1 border-b px-4 py-2 text-text-3 text-xs transition-colors hover:text-foreground"
      >
        <ChevronLeftIcon className="size-3.5" aria-hidden="true" />
        {t("templates.properties.templateStyles")}
        <ChevronRightIcon className="size-3 text-text-4" aria-hidden="true" />
        <span className="font-medium text-text-1">{label}</span>
      </button>
      <div className="flex items-start gap-3 border-border-1 border-b px-4 py-3">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-soft-fg"
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-sm text-text-1">{label}</span>
            {isDynamic ? (
              <span className="inline-flex items-center gap-1 rounded border border-status-yellow/30 bg-status-yellow-soft px-1.5 py-0.5 font-medium text-status-yellow-fg text-xxs">
                <SparklesIcon className="size-3" aria-hidden="true" />
                {t("templates.editor.block.resolvesAtViewTime")}
              </span>
            ) : null}
          </div>
          {isDynamic ? (
            <p className="mt-1 text-text-3 text-xs">
              {selected.kind === "attendee_table"
                ? t("templates.editor.blockConfig.blockHelp")
                : t("templates.editor.block.placeholderOnly")}
            </p>
          ) : null}
        </div>
        <SelectedBlockControls
          editor={editor}
          selected={selected}
          disabled={disabled}
        />
      </div>
    </>
  );
};

export const PropertiesPanel = ({
  editor,
  selected,
  style,
  onStyleChange,
  typeValue,
  onTypeChange,
  typeLocked,
  tab,
  onTabChange,
  onClose,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock | null;
  style: TemplateStyleConfiguration;
  onStyleChange: (next: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  tab: "styles" | "block";
  onTabChange: (next: "styles" | "block") => void;
  onClose?: (() => void) | undefined;
  disabled: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between border-border-1 border-b px-4 py-3">
        <span className="font-semibold text-sm text-text-1">
          {t("templates.properties.title")}
        </span>
        {onClose ? (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={t("templates.actions.cancel")}
            onClick={onClose}
          >
            <XIcon className="size-4" />
          </Button>
        ) : null}
      </div>
      <Tabs
        value={tab}
        onValueChange={(next) => onTabChange(next as "styles" | "block")}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList variant="line" className="mx-4 mt-1 shrink-0">
          <TabsTrigger value="styles">
            {t("templates.properties.templateStyles")}
          </TabsTrigger>
          <TabsTrigger value="block" className="gap-1">
            {t("templates.properties.selectedBlock")}
            <span className="text-text-4">
              {selected
                ? t(`templates.blocks.${selected.kind}` as TranslationKey)
                : t("templates.properties.selectedBlockNone")}
            </span>
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="styles"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
          >
            <TemplateStylesForm
              value={style}
              onChange={onStyleChange}
              typeValue={typeValue}
              onTypeChange={onTypeChange}
              typeLocked={typeLocked}
              disabled={disabled}
            />
          </motion.div>
        </TabsContent>
        <TabsContent
          value="block"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: "easeOut" }}
          >
            {selected ? (
              <>
                <SelectedBlockHeader
                  editor={editor}
                  selected={selected}
                  disabled={disabled}
                  onBack={() => onTabChange("styles")}
                />
                <BlockConfigPanel
                  editor={editor}
                  selected={selected}
                  disabled={disabled}
                />
              </>
            ) : (
              <p className="p-4 text-text-3 text-sm">
                {t("templates.properties.noSelection")}
              </p>
            )}
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
