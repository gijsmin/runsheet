import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  type BlockNode,
  isBlockAllowedForType,
  listEnforcedRequiredKinds,
  type TemplateType,
} from "@runsheet/validation";
import {
  CheckIcon,
  ImageIcon,
  MinusIcon,
  PlusIcon,
  TextIcon,
} from "lucide-react";
import { useRef } from "react";
import type { TemplateUploadHandler } from "../core/editor-state";
import { blockLabelKey } from "../registries/block-card-registry";

type InsertEntry = {
  kind: BlockNode["type"];
  icon: typeof TextIcon;
  label: TranslationKey;
  hint: TranslationKey;
};

const INSERTABLE: InsertEntry[] = [
  {
    kind: "section",
    icon: TextIcon,
    label: "templates.editor.addMenu.section",
    hint: "templates.editor.addMenu.sectionHint",
  },
  {
    kind: "image",
    icon: ImageIcon,
    label: "templates.editor.addMenu.image",
    hint: "templates.editor.addMenu.imageHint",
  },
  {
    kind: "divider",
    icon: MinusIcon,
    label: "templates.editor.addMenu.divider",
    hint: "templates.editor.addMenu.dividerHint",
  },
];

const defaultSection = (): BlockNode => ({
  type: "section",
  attrs: { showTitle: true },
  content: [{ type: "paragraph" }],
});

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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const entries = INSERTABLE.filter((entry) =>
    isBlockAllowedForType(entry.kind, templateType),
  );
  const includedRequired = listEnforcedRequiredKinds(templateType).filter(
    (kind) => includedKinds.has(kind),
  );

  const insert = (kind: BlockNode["type"]) => {
    if (kind === "section") onInsert(defaultSection());
    else if (kind === "divider") onInsert({ type: "divider" });
    else if (kind === "image") fileInputRef.current?.click();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const fileId = await uploadHandler(file);
    if (fileId) onInsert({ type: "image", attrs: { fileId } });
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
          event.target.value = "";
        }}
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
                <DropdownMenuItem
                  key={kind}
                  disabled
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <CheckIcon className="size-4" aria-hidden="true" />
                    {t(blockLabelKey(kind))}
                  </span>
                  <span className="text-xs">
                    {t("templates.editor.addMenu.included")}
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
