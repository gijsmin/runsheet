import type { ConflictSnapshot } from "@/sync/conflict-repository";
import type { StoredCustomField } from "../attendee.types";
import { formatEventDate } from "./format-event-date";

export type ConflictContext = {
  customFields: readonly StoredCustomField[];
  guestlists: readonly { id: string; name: string }[];
  dates: readonly { id: string; startsAt: string; name: string | null }[];
  timezone: string;
};

export type ConflictFieldPresentation = {
  field: string;
  label: string;
  serverValue: string;
  localValue: string;
  /** Which read row the inline flag anchors to. */
  anchor:
    | { kind: "name" }
    | { kind: "email" }
    | { kind: "guestlist" }
    | { kind: "dates" }
    | { kind: "customField"; customFieldId: string };
};

const EMPTY = "(empty)";

const renderScalar = (value: unknown): string => {
  if (value === null || value === undefined) return EMPTY;
  if (Array.isArray(value)) {
    return value.length === 0 ? EMPTY : value.map(String).join(" · ");
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const text = String(value);
  return text.length === 0 ? EMPTY : text;
};

/**
 * Human-readable rendering of a conflict record's per-field snapshots. The
 * record stores only the conflicting fields (`sync/merge.ts`), so this is a
 * direct translation — names looked up through the guestlist/date/definition
 * context the detail screen already holds.
 */
export const conflictFieldPresentations = (
  parsed: {
    fields: readonly string[];
    serverSnapshot: ConflictSnapshot;
    localSnapshot: ConflictSnapshot;
  },
  context: ConflictContext,
): readonly ConflictFieldPresentation[] => {
  const guestlistName = (id: string | undefined): string => {
    if (!id) return EMPTY;
    return (
      context.guestlists.find((guestlist) => guestlist.id === id)?.name ?? id
    );
  };
  const dateNames = (ids: readonly string[] | undefined): string => {
    if (!ids || ids.length === 0) return EMPTY;
    return ids
      .map((id) => {
        const date = context.dates.find((candidate) => candidate.id === id);
        if (!date) return id;
        return date.name ?? formatEventDate(date.startsAt, context.timezone);
      })
      .join(" · ");
  };
  const customValue = (
    snapshot: ConflictSnapshot,
    customFieldId: string,
  ): string =>
    renderScalar(
      snapshot.customFieldValues?.find(
        (entry) => entry.customFieldId === customFieldId,
      )?.value,
    );

  return parsed.fields.flatMap((field): ConflictFieldPresentation[] => {
    if (field === "__deleted__") return [];
    if (field === "name") {
      return [
        {
          field,
          label: "Name",
          serverValue: renderScalar(parsed.serverSnapshot.name),
          localValue: renderScalar(parsed.localSnapshot.name),
          anchor: { kind: "name" },
        },
      ];
    }
    if (field === "email") {
      return [
        {
          field,
          label: "Email",
          serverValue: renderScalar(parsed.serverSnapshot.email),
          localValue: renderScalar(parsed.localSnapshot.email),
          anchor: { kind: "email" },
        },
      ];
    }
    if (field === "guestlistId") {
      return [
        {
          field,
          label: "Guestlist",
          serverValue: guestlistName(parsed.serverSnapshot.guestlistId),
          localValue: guestlistName(parsed.localSnapshot.guestlistId),
          anchor: { kind: "guestlist" },
        },
      ];
    }
    if (field === "eventDateIds") {
      return [
        {
          field,
          label: "Event dates",
          serverValue: dateNames(parsed.serverSnapshot.eventDateIds),
          localValue: dateNames(parsed.localSnapshot.eventDateIds),
          anchor: { kind: "dates" },
        },
      ];
    }
    if (field.startsWith("customFieldValues:")) {
      const customFieldId = field.slice("customFieldValues:".length);
      const definition = context.customFields.find(
        (candidate) => candidate.id === customFieldId,
      );
      return [
        {
          field,
          label: definition?.label ?? "Detail",
          serverValue: customValue(parsed.serverSnapshot, customFieldId),
          localValue: customValue(parsed.localSnapshot, customFieldId),
          anchor: { kind: "customField", customFieldId },
        },
      ];
    }
    return [];
  });
};
