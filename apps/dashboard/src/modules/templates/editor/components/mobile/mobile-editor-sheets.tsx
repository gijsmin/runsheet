import { useTranslation } from "@runsheet/i18n";
import {
  type BlockNode,
  getTemplateDefinition,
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
import type { EventHeaderPreviewData } from "../cards/system-block-preview";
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
  | { type: "managed"; id: string };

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
  resolveImageUrl,
  eventHeaderPreview,
  uploadHandler,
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
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  onOpenCustomVisibility: (id: string) => void;
}) => {
  const t = useTranslation();
  const close = () => onSheetChange(null);
  const onOpenChange = (open: boolean) => {
    if (!open) close();
  };
  const labelOf = (node: BlockNode): string =>
    blockTitleOverride(node) ?? t(blockLabelKey(node.type));

  const block = sheet
    ? (doc.blocks.find((b) => b.id === sheet.id) ?? null)
    : null;
  if (!sheet || !block) return null;
  const node = block.node;
  const capabilities = resolveBlockCapabilities(node.type, templateType);
  const label = labelOf(node);
  // Surface-specific section descriptor for the actions-sheet subtitle.
  const sectionSubtitle =
    getTemplateDefinition(templateType).surface === "email"
      ? t("templates.editor.mobile.emailSection")
      : t("templates.editor.mobile.briefingSection");

  if (sheet.type === "actions" && node.type === "section") {
    return (
      <MobileBlockActionsSheet
        open
        onOpenChange={onOpenChange}
        node={node}
        label={label}
        subtitle={sectionSubtitle}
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
        onChange={(next) => doc.replace(sheet.id, next)}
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
        resolveImageUrl={resolveImageUrl}
        eventHeaderPreview={eventHeaderPreview}
        uploadHandler={uploadHandler}
        onChange={(next) => doc.replace(sheet.id, next)}
      />
    );
  }

  return null;
};
