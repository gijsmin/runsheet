import type { AttendeeDetailsDensity } from "@runsheet/validation";
import type { BriefingData } from "./briefing-data";
import type { AttendeeDetailRow, ResolvedAttendeeDetails } from "./model";

const valueToText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
};

/**
 * Resolves the personalized single-attendee description list (spec 0037, task
 * 05). v1 field set: Attendee (full name), Partner (the attendee's guestlist),
 * Email, then custom-field
 * values (when `showCustomFields`). Missing values are omitted (no empty rows);
 * if nothing resolves the block is omitted entirely (returns null). The fixed
 * labels are English — the briefing is single-language (multi-language is a spec
 * non-goal); custom-field labels come from the workspace's definitions.
 */
export const resolveAttendeeDetailsBlock = (
  config: {
    showCustomFields: boolean;
    heading?: string | undefined;
    density?: AttendeeDetailsDensity | undefined;
  },
  data: BriefingData,
): ResolvedAttendeeDetails | null => {
  const rows: AttendeeDetailRow[] = [];
  const push = (label: string, value: string): void => {
    if (value.trim() !== "") rows.push({ label, value });
  };

  push("Attendee", data.attendee.name ?? "");
  // The design's "Partner" row maps to the attendee's guestlist (task 05
  // acceptance: "guestlist→Partner mapping"); the value is the guestlist name.
  push("Partner", data.guestlist.name ?? "");
  push("Email", data.attendee.email ?? "");

  if (config.showCustomFields) {
    for (const field of data.customFields) {
      push(field.label, valueToText(field.value));
    }
  }

  if (rows.length === 0) return null;
  return {
    type: "attendee_details",
    heading: config.heading?.trim() || null,
    density: config.density ?? "comfortable",
    rows,
  };
};
