import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import type { BlockNode, TemplateType } from "@runsheet/validation";
import { CheckIcon, PlusIcon } from "lucide-react";
import type { TemplateUploadHandler } from "../core/editor-state";
import { useBlockInserter } from "../lib/use-block-inserter";
import { blockLabelKey } from "../registries/block-card-registry";

/**
 * The type-aware "Add section / block" menu. Offers the editable blocks the type
 * allows (rich-text section, image, divider) and lists the type's required system
 * blocks as disabled "included" entries — never duplicating a required block.
 */
export const AddBlockMenu = ({
  templateType,
  includedKinds,
  uploadHandler,
  label,
  onInsert,
}: {
  templateType: TemplateType;
  includedKinds: ReadonlySet<string>;
  uploadHandler: TemplateUploadHandler;
  label: string;
  onInsert: (node: BlockNode) => void;
}) => {
  const t = useTranslation();
  const { entries, includedRequired, insert, fileInputRef, onFileChange } =
    useBlockInserter({ templateType, includedKinds, uploadHandler, onInsert });

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed"
            />
          }
        >
          <PlusIcon className="size-4" data-icon="inline-start" />
          {label}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <div className="flex items-center justify-between gap-2 px-2 pt-1.5 pb-1">
            <span className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
              {label}
            </span>
            <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-[11px] text-text-3">
              {t(`templates.types.${templateType}`)}
            </span>
          </div>
          <DropdownMenuSeparator />
          {entries.map((entry) => {
            const Icon = entry.icon;
            return (
              <DropdownMenuItem
                key={entry.kind}
                onClick={() => insert(entry.kind)}
              >
                <Icon aria-hidden="true" />
                <span className="flex flex-col">
                  <span className="text-sm">{t(entry.label)}</span>
                  <span className="text-text-4 text-xs">{t(entry.hint)}</span>
                </span>
              </DropdownMenuItem>
            );
          })}
          {includedRequired.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              {includedRequired.map((kind) => (
                <DropdownMenuItem key={kind} disabled>
                  <CheckIcon className="size-4" aria-hidden="true" />
                  <span className="flex flex-col">
                    <span className="text-sm">{t(blockLabelKey(kind))}</span>
                    <span className="text-text-4 text-xs">
                      {t("templates.editor.addMenu.includedNote")}
                    </span>
                  </span>
                </DropdownMenuItem>
              ))}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
