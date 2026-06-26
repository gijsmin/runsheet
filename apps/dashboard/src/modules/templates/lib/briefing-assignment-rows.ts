/**
 * Pure mapping for the briefing-assignment matrix: turns the event's guestlists
 * plus their existing briefing-slot assignments into one presentational row per
 * guestlist, and decides which mutation a selected Select option implies.
 *
 * Kept framework-free (no GraphQL/React types) so it is unit-testable in
 * isolation; the container adapts query results into these inputs.
 */

/** The slot state a guestlist row resolves to. */
export type BriefingResolvedState = "use-template" | "disabled" | "not-set";

/** A guestlist as the matrix needs it (identity + sort order). */
export type GuestlistInput = {
  id: string;
  name: string;
  sortOrder: number;
};

/** An existing briefing-slot assignment as the matrix needs it. */
export type AssignmentInput = {
  guestlistId: string;
  mode: "USE_TEMPLATE" | "DISABLED";
  templateId: string | null;
  templateName: string | null;
};

/** One presentational matrix row. */
export type BriefingAssignmentRow = {
  guestlistId: string;
  guestlistName: string;
  state: BriefingResolvedState;
  /** Set only when `state === "use-template"`. */
  templateId: string | null;
  /** The assigned template's name when `state === "use-template"`, else null. */
  templateName: string | null;
};

/**
 * The decision a selected option implies. A `set` decision carries the
 * `templateId` to pass to `setTemplateAssignment` (null = disable/opt-out); a
 * `clear` decision calls `clearTemplateAssignment`; `noop` means the selection
 * matched the row's current state (skip the network round-trip).
 */
export type BriefingAssignmentDecision =
  | { kind: "set"; templateId: string | null }
  | { kind: "clear" }
  | { kind: "noop" };

/** Sentinel Select values for the two non-template options. */
export const BRIEFING_OPTION_DISABLED = "__briefing_disabled__";
export const BRIEFING_OPTION_NOT_SET = "__briefing_not_set__";

/**
 * Builds matrix rows: one per guestlist (sorted by `sortOrder`, then name),
 * joined to its assignment if present. Assignments without a matching guestlist
 * (e.g. event-level slots) are ignored here.
 */
export const buildBriefingAssignmentRows = (
  guestlists: readonly GuestlistInput[],
  assignments: readonly AssignmentInput[],
): BriefingAssignmentRow[] => {
  const byGuestlist = new Map<string, AssignmentInput>();
  for (const assignment of assignments) {
    byGuestlist.set(assignment.guestlistId, assignment);
  }

  return [...guestlists]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((guestlist): BriefingAssignmentRow => {
      const assignment = byGuestlist.get(guestlist.id);
      if (!assignment) {
        return {
          guestlistId: guestlist.id,
          guestlistName: guestlist.name,
          state: "not-set",
          templateId: null,
          templateName: null,
        };
      }
      if (assignment.mode === "DISABLED") {
        return {
          guestlistId: guestlist.id,
          guestlistName: guestlist.name,
          state: "disabled",
          templateId: null,
          templateName: null,
        };
      }
      return {
        guestlistId: guestlist.id,
        guestlistName: guestlist.name,
        state: "use-template",
        templateId: assignment.templateId,
        templateName: assignment.templateName,
      };
    });
};

/** The current Select value that reflects a row's resolved state. */
export const briefingRowSelectValue = (row: BriefingAssignmentRow): string => {
  if (row.state === "disabled") return BRIEFING_OPTION_DISABLED;
  if (row.state === "not-set") return BRIEFING_OPTION_NOT_SET;
  return row.templateId ?? BRIEFING_OPTION_NOT_SET;
};

/**
 * Maps a newly-selected Select value to the mutation it implies, given the row's
 * current state. Returns `noop` when the selection matches the current state so
 * callers can skip redundant writes.
 */
export const decideBriefingAssignment = (
  row: BriefingAssignmentRow,
  selectedValue: string,
): BriefingAssignmentDecision => {
  const current = briefingRowSelectValue(row);
  if (selectedValue === current) return { kind: "noop" };

  if (selectedValue === BRIEFING_OPTION_NOT_SET) return { kind: "clear" };
  if (selectedValue === BRIEFING_OPTION_DISABLED) {
    return { kind: "set", templateId: null };
  }
  return { kind: "set", templateId: selectedValue };
};
