import type { TranslationKey } from "@runsheet/i18n";
import type { BlockNode } from "@runsheet/validation";

/** Per-kind "what this system block shows" description (else a generic note). */
const MANAGED_DESCRIPTION: Partial<Record<BlockNode["type"], TranslationKey>> =
  {
    event_header: "templates.editor.managed.event_header",
    attendee_details: "templates.editor.managed.attendee_details",
    credential_summary: "templates.editor.managed.credential_summary",
    attendee_table: "templates.editor.managed.attendee_table",
    confirmation_details: "templates.editor.managed.confirmation_details",
  };

/** The i18n key describing what a managed/system block fills in at render time. */
export const managedDescriptionKey = (
  kind: BlockNode["type"],
): TranslationKey =>
  MANAGED_DESCRIPTION[kind] ?? "templates.editor.managed.placeholderNote";

/** Short card subtitle for a required system block (under the card title). */
const CARD_SUBTITLE: Partial<Record<BlockNode["type"], TranslationKey>> = {
  event_header: "templates.editor.managed.cardEventHeader",
  attendee_details: "templates.editor.managed.cardAttendeeDetails",
};

/** The card-subtitle i18n key for a required system block, if it has one. */
export const managedCardSubtitleKey = (
  kind: BlockNode["type"],
): TranslationKey | undefined => CARD_SUBTITLE[kind];

/** Inspector subtitle for a required system block (under the REQUIRED title). */
const PANEL_SUBTITLE: Partial<Record<BlockNode["type"], TranslationKey>> = {
  event_header: "templates.editor.managed.panelEventHeader",
  attendee_details: "templates.editor.managed.panelAttendeeDetails",
};

/** The inspector-subtitle i18n key for a required system block, if it has one. */
export const managedPanelSubtitleKey = (
  kind: BlockNode["type"],
): TranslationKey | undefined => PANEL_SUBTITLE[kind];
