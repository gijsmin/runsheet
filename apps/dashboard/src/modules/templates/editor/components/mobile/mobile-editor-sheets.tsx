import { useTranslation } from "@runsheet/i18n";
import {
  type BlockNode,
  resolveBlockCapabilities,
  type TemplateType,
} from "@runsheet/validation";
import type { TemplateUploadHandler } from "../../core/editor-state";
import {
  blockLabelKey,
  blockTitleOverride,
} from "../../registries/block-card-registry";
import type { ConditionValueOption } from "../../registries/template-condition-catalog";
import type { BlockDocumentApi } from "../../state/use-block-document";
import { MobileAddBlockSheet } from "./mobile-add-block-sheet";
import { MobileBlockActionsSheet } from "./mobile-block-actions-sheet";
import { MobileButtonSettingsSheet } from "./mobile-button-settings-sheet";
import { MobileManagedDetailsSheet } from "./mobile-managed-details-sheet";
import { MobileSectionSettingsSheet } from "./mobile-section-settings-sheet";
import { MobileVisibilitySheet } from "./mobile-visibility-sheet";

/** Which mobile sheet is open (and for which block). */
export type MobileSheet =
  | { type: "actions"; id: string }
  | { type: "section"; id: string }
  | { type: "visibility"; id: string }
  | { type: "button"; id: string }
  | { type: "managed"; id: string }
  | { type: "add" };

/**
 * Routes the open mobile sheet to its component, resolving the target block from
 * the document. The desktop right panel is replaced by these bottom sheets on
 * mobile; the settings bodies are shared with the desktop panels.
 */
export const MobileEditorSheets = ({
  sheet,
  onSheetChange,
  doc,
  templateType,
  accentDefault,
  guestlistOptions,
  supportsVisibility,
  readOnly,
  includedKinds,
  uploadHandler,
  addTitle,
  addSubtitle,
  onOpenCustomVisibility,
}: {
  sheet: MobileSheet | null;
  onSheetChange: (sheet: MobileSheet | null) => void;
  doc: BlockDocumentApi;
  templateType: TemplateType;
  accentDefault: string;
  guestlistOptions: ConditionValueOption[];
  supportsVisibility: boolean;
  readOnly: boolean;
  includedKinds: ReadonlySet<string>;
  uploadHandler: TemplateUploadHandler;
  addTitle: string;
  addSubtitle: string;
  onOpenCustomVisibility: (id: string) => void;
}) => {
  const t = useTranslation();
  const close = () => onSheetChange(null);
  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };
  const labelOf = (node: BlockNode): string =>
    blockTitleOverride(node) ?? t(blockLabelKey(node.type));

  if (sheet?.type === "add") {
    return (
      <MobileAddBlockSheet
        open
        onOpenChange={onOpenChange}
        templateType={templateType}
        includedKinds={includedKinds}
        uploadHandler={uploadHandler}
        title={addTitle}
        subtitle={addSubtitle}
        onInsert={(node) => doc.insert(node)}
      />
    );
  }

  const block = sheet
    ? (doc.blocks.find((b) => b.id === sheet.id) ?? null)
    : null;
  if (!sheet || !block) return null;
  const node = block.node;
  const capabilities = resolveBlockCapabilities(node.type, templateType);
  const label = labelOf(node);

  if (sheet.type === "actions" && node.type === "section") {
    return (
      <MobileBlockActionsSheet
        open
        onOpenChange={onOpenChange}
        node={node}
        label={label}
        capabilities={capabilities}
        supportsVisibility={supportsVisibility}
        guestlistOptions={guestlistOptions}
        onEdit={() => onSheetChange({ type: "section", id: sheet.id })}
        onVisibility={() => onSheetChange({ type: "visibility", id: sheet.id })}
        onMove={(direction) => {
          doc.move(sheet.id, direction);
          close();
        }}
        onDuplicate={() => {
          doc.duplicate(sheet.id);
          close();
        }}
        onRemove={() => {
          doc.remove(sheet.id);
          close();
        }}
      />
    );
  }

  if (sheet.type === "section" && node.type === "section") {
    return (
      <MobileSectionSettingsSheet
        open
        onOpenChange={onOpenChange}
        node={node}
        readOnly={readOnly}
        onChange={(next) => doc.replace(sheet.id, next)}
      />
    );
  }

  if (sheet.type === "visibility" && node.type === "section") {
    return (
      <MobileVisibilitySheet
        open
        onOpenChange={onOpenChange}
        sectionTitle={label}
        value={node.attrs.visibility}
        guestlistOptions={guestlistOptions}
        readOnly={readOnly}
        onChange={(visibility) =>
          doc.replace(sheet.id, {
            ...node,
            attrs: { ...node.attrs, visibility },
          })
        }
        onEditCustom={() => {
          onOpenCustomVisibility(sheet.id);
          close();
        }}
      />
    );
  }

  if (sheet.type === "button" && node.type === "email_button") {
    return (
      <MobileButtonSettingsSheet
        open
        onOpenChange={onOpenChange}
        node={node}
        label={label}
        accentDefault={accentDefault}
        readOnly={readOnly}
        movable={capabilities.movable}
        onChange={(next) => doc.replace(sheet.id, next)}
        onMove={(direction) => doc.move(sheet.id, direction)}
      />
    );
  }

  if (sheet.type === "managed") {
    return (
      <MobileManagedDetailsSheet
        open
        onOpenChange={onOpenChange}
        node={node}
        label={label}
        removable={capabilities.removable}
        readOnly={readOnly}
        onChange={(next) => doc.replace(sheet.id, next)}
      />
    );
  }

  return null;
};
