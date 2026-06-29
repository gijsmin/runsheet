import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";

/** Per-kind "what this system block shows" description (else a generic note). */
const MANAGED_DESCRIPTION: Partial<Record<BlockNode["type"], TranslationKey>> =
  {
    event_header: "templates.editor.managed.event_header",
    attendee_details: "templates.editor.managed.attendee_details",
    assigned_items: "templates.editor.managed.assigned_items",
    credential_summary: "templates.editor.managed.credential_summary",
    attendee_table: "templates.editor.managed.attendee_table",
    confirmation_details: "templates.editor.managed.confirmation_details",
  };

/** The i18n key describing what a managed/system block fills in at render time. */
export const managedDescriptionKey = (
  kind: BlockNode["type"],
): TranslationKey =>
  MANAGED_DESCRIPTION[kind] ?? "templates.editor.managed.placeholderNote";

/**
 * The body of a system block card: a short description of what Runsheet fills in
 * at render time. The values themselves are not author-editable.
 */
export const ManagedPlaceholder = ({ kind }: { kind: BlockNode["type"] }) => {
  const t = useTranslation();
  return (
    <p className="text-text-3 text-xs">{t(managedDescriptionKey(kind))}</p>
  );
};
