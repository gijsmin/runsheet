import type {
  AttendeeDetailsDensity,
  AttendeeDetailsField,
} from "@runsheet/validation";
import type { BriefingData } from "./briefing-data";
import type { AttendeeDetailRow, ResolvedAttendeeDetails } from "./model";
import { resolveBriefingVariable } from "./resolve-variables";

// `[object Object]`-safe: null/undefined → "", primitive → String, array →
// joined display values, any other object → "" (never "[object Object]").
const valueToText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) {
    return value
      .map(valueToText)
      .filter((part) => part !== "")
      .join(", ");
  }
  if (typeof value === "object") return "";
  return String(value);
};

/**
 * Resolves one configured field to a display string. A `variable` source goes
 * through the shared catalog-gated variable resolver; a `customField` source is
 * looked up by its portable per-guestlist `key` and fails soft to "" when the
 * current guestlist has no such field (or the key is blank). The `customFields`
 * ("all") group is expanded by the caller into one row per field, so it never
 * reaches here — the defensive "" keeps an unexpected source from crashing.
 */
export const resolveAttendeeDetailsFieldValue = (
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

/**
 * Resolves the personalized single-attendee description list (spec 0037, task
 * 05). Two paths:
 *  - Legacy (no `config.fields`): the fixed Attendee/Partner/Email rows plus all
 *    custom-field values when `showCustomFields` — byte-identical to before.
 *  - Configured (`config.fields` present): authoritative; rows render in order,
 *    hidden rows are skipped, custom fields come only from explicit rows (the
 *    `customFields`/"all" group and/or specific `customField` rows), and
 *    `showCustomFields` no longer auto-appends.
 *
 * Empty values are skipped unless a field opts in via `showWhenEmpty`. If nothing
 * resolves the block is omitted entirely (returns null). Fixed labels are English
 * — the briefing is single-language (a spec non-goal); custom-field labels come
 * from the workspace's definitions.
 */
export const resolveAttendeeDetailsBlock = (
  config: {
    showCustomFields: boolean;
    heading?: string | undefined;
    density?: AttendeeDetailsDensity | undefined;
    fields?: AttendeeDetailsField[] | undefined;
  },
  data: BriefingData,
): ResolvedAttendeeDetails | null => {
  const rows: AttendeeDetailRow[] = [];
  const push = (label: string, value: string, showWhenEmpty: boolean): void => {
    if (value.trim() === "" && !showWhenEmpty) return;
    rows.push({ label, value });
  };

  if (!config.fields) {
    push("Attendee", data.attendee.name ?? "", false);
    // The design's "Partner" row maps to the attendee's guestlist (task 05
    // acceptance: "guestlist→Partner mapping"); the value is the guestlist name.
    push("Partner", data.guestlist.name ?? "", false);
    push("Email", data.attendee.email ?? "", false);
    if (config.showCustomFields) {
      for (const field of data.customFields) {
        push(field.label, valueToText(field.value), false);
      }
    }
  } else {
    for (const field of config.fields) {
      if (!field.visible) continue;
      const showWhenEmpty = field.showWhenEmpty ?? false;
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
      );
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
