import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { formatCustomFieldDisplay } from "@/modules/attendees/lib/attendee-detail-fields";
import { toValueEntries } from "@/modules/attendees/lib/attendee-form-model";

/** Matches the custom field whose value seeds the header subtitle (role/company). */
const SUBTITLE_DETAIL_LABEL = /role|title|company/i;

/**
 * Resolves the header subtitle's middle segment: the first role/title/company
 * custom-field value that renders to a non-empty string, else `null`.
 */
export const getAttendeeSubtitleDetail = (
  customFieldValues: AttendeeDetailRecord["customFieldValues"],
  labels: { checkboxYes: string; multiSelectSeparator: string },
): string | null => {
  const valueById = new Map(
    toValueEntries(customFieldValues).map((entry) => [
      entry.customFieldId,
      entry.value,
    ]),
  );
  for (const entry of customFieldValues) {
    const field = entry.customField;
    if (!SUBTITLE_DETAIL_LABEL.test(field.label)) continue;
    const display = formatCustomFieldDisplay(
      field,
      valueById.get(field.id) ?? null,
      labels,
    );
    if (display.length > 0) return display;
  }
  return null;
};
