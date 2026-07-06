import type {
  AttendeeDetailsConfig,
  AttendeeDetailsField,
} from "@runsheet/validation";
import type { BriefingData } from "./briefing-data";
import type {
  AttendeeDetailRow,
  AttendeeDetailRowValueKind,
  ResolvedAttendeeDetails,
} from "./model";
import { resolveBriefingVariable, valueToText } from "./resolve-variables";

/**
 * Resolves one configured field to a display string. A `variable` source goes
 * through the shared catalog-gated variable resolver; a `customField` source is
 * looked up by its portable per-guestlist `key` and fails soft to "" when the
 * current guestlist has no such field (or the key is blank). The `customFields`
 * ("all") group is expanded by the caller into one row per field, so it never
 * reaches here — the defensive "" keeps an unexpected source from crashing.
 */
const resolveAttendeeDetailsFieldValue = (
  field: AttendeeDetailsField,
  data: BriefingData,
): string => {
  const { source } = field;
  if (source.type === "variable") {
    return resolveBriefingVariable(
      { scope: source.scope, key: source.key },
      data,
    );
  }
  if (source.type === "customField") {
    if (source.key.trim() === "") return "";
    const match = data.customFields.find((f) => f.key === source.key);
    return match ? valueToText(match.value) : "";
  }
  return "";
};

const valueKindForField = (
  field: AttendeeDetailsField,
): AttendeeDetailRowValueKind | undefined =>
  field.source.type === "variable" &&
  field.source.scope === "assignedItems" &&
  field.source.key === "list"
    ? "assigned_items"
    : undefined;

/**
 * Resolves the personalized single-attendee description list. Configured rows
 * render in order; hidden rows are skipped; `customFields`/"all" expands to the
 * attendee's current custom-field values.
 */
export const resolveAttendeeDetailsBlock = (
  config: AttendeeDetailsConfig,
  data: BriefingData,
): ResolvedAttendeeDetails | null => {
  const rows: AttendeeDetailRow[] = [];
  const push = (
    label: string,
    value: string,
    showWhenEmpty: boolean,
    valueKind?: AttendeeDetailRowValueKind,
  ): void => {
    if (value.trim() === "" && !showWhenEmpty) return;
    rows.push({ label, value, ...(valueKind ? { valueKind } : {}) });
  };

  const showWhenEmpty = config.showWhenEmpty ?? false;
  for (const field of config.fields) {
    if (field.visible === false) continue;
    if (field.source.type === "customFields") {
      for (const cf of data.customFields) {
        push(cf.label, valueToText(cf.value), showWhenEmpty);
      }
      continue;
    }
    push(
      field.label,
      resolveAttendeeDetailsFieldValue(field, data),
      showWhenEmpty,
      valueKindForField(field),
    );
  }

  if (rows.length === 0) return null;
  return {
    type: "attendee_details",
    heading: config.heading?.trim() || null,
    density: config.density ?? "comfortable",
    rows,
  };
};
