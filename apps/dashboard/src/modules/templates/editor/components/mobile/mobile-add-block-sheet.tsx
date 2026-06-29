import { useTranslation } from "@runsheet/i18n";
import type { BlockNode, TemplateType } from "@runsheet/validation";
import { CheckIcon, PlusIcon } from "lucide-react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import { useBlockInserter } from "../../lib/use-block-inserter";
import { blockLabelKey } from "../../registries/block-card-registry";
import { EditorBottomSheet } from "./editor-bottom-sheet";

/**
 * Mobile "Add a section / block" sheet — the type-aware insertable rows (rich
 * text section, image, divider) plus the type's required system blocks shown as
 * already-included. Shares the insert/upload logic with the desktop add menu.
 */
export const MobileAddBlockSheet = ({
  open,
  onOpenChange,
  templateType,
  includedKinds,
  uploadHandler,
  title,
  subtitle,
  onInsert,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateType: TemplateType;
  includedKinds: ReadonlySet<string>;
  uploadHandler: TemplateUploadHandler;
  title: string;
  subtitle: string;
  onInsert: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  const { entries, includedRequired, insert, fileInputRef, onFileChange } =
    useBlockInserter({
      templateType,
      includedKinds,
      uploadHandler,
      onInsert: (node) => {
        onInsert(node);
        onOpenChange(false);
      },
    });

  return (
    <EditorBottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      subtitle={subtitle}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
      <div className="divide-y divide-border-1">
        {entries.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.kind}
              type="button"
              onClick={() => insert(entry.kind)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-text-3">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-text-1">
                  {t(entry.label)}
                </span>
                <span className="block text-text-4 text-xs">
                  {t(entry.hint)}
                </span>
              </span>
              <PlusIcon
                className="size-4 shrink-0 text-text-3"
                aria-hidden="true"
              />
            </button>
          );
        })}
        {includedRequired.map((kind) => (
          <div
            key={kind}
            className="flex items-center gap-3 px-4 py-3 text-text-3"
          >
            <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-sm">{t(blockLabelKey(kind))}</span>
            <span className="text-xs">
              {t("templates.editor.addMenu.included")}
            </span>
          </div>
        ))}
      </div>
    </EditorBottomSheet>
  );
};
