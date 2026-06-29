import type { TranslationKey } from "@runsheet/i18n";
import {
  type BlockKind,
  type BlockNode,
  isBlockAllowedForType,
  listEnforcedRequiredKinds,
  type TemplateType,
} from "@runsheet/validation";
import { ImageIcon, MinusIcon, TextIcon } from "lucide-react";
import { type ChangeEvent, type RefObject, useRef } from "react";
import type { TemplateUploadHandler } from "../core/editor-state";

export type InsertEntry = {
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

export type BlockInserter = {
  /** Editable blocks the type allows (section / image / divider). */
  entries: InsertEntry[];
  /** Enforced required system blocks already present (shown as "included"). */
  includedRequired: BlockKind[];
  /** Inserts a block kind (image opens the file picker). */
  insert: (kind: BlockNode["type"]) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

/**
 * Shared "add block" behavior for the type-aware add menu (desktop) and the
 * mobile add sheet: the allowed entries, the already-included required blocks,
 * and the insert/file-upload flow. The caller renders the hidden file input with
 * `fileInputRef` + `onFileChange`.
 */
export const useBlockInserter = ({
  templateType,
  includedKinds,
  uploadHandler,
  onInsert,
}: {
  templateType: TemplateType;
  includedKinds: ReadonlySet<string>;
  uploadHandler: TemplateUploadHandler;
  onInsert: (node: BlockNode) => void;
}): BlockInserter => {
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

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void uploadHandler(file).then((fileId) => {
      if (fileId) onInsert({ type: "image", attrs: { fileId } });
    });
  };

  return { entries, includedRequired, insert, fileInputRef, onFileChange };
};
