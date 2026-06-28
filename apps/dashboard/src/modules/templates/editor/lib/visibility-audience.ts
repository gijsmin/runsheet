/**
 * Maps a visibility rule's conditions to a friendly "Shown to" audience for the
 * simple right-panel control, using ONLY existing persisted condition semantics:
 *
 * - no conditions → everyone
 * - one or more `guestlist.id equals` conditions (single, or several with `any`
 *   logic) whose guestlists still exist → those guestlist names
 * - anything else (other sources/operators, `all` over several guestlists, or a
 *   deleted guestlist) → custom (edited in the detailed dialog)
 *
 * No schema, render, or validation changes — richer audiences (attendee type,
 * custom fields, assigned items, dates) and hide/exclude mode are future gaps.
 */
export type AudienceConditionValue = { kind: string; id?: string | undefined };

export type AudienceCondition = {
  source: string;
  field: string;
  operator: string;
  value: AudienceConditionValue;
};

export type AudienceSummary =
  | { kind: "everyone" }
  | { kind: "guestlists"; names: string[] }
  | { kind: "custom" };

const isGuestlistEquals = (condition: AudienceCondition): boolean =>
  condition.source === "guestlist" &&
  condition.field === "id" &&
  condition.operator === "equals" &&
  condition.value.kind === "id";

export const summarizeVisibilityAudience = (
  conditions: readonly AudienceCondition[],
  logic: string,
  guestlistNameById: ReadonlyMap<string, string>,
): AudienceSummary => {
  if (conditions.length === 0) return { kind: "everyone" };

  const allGuestlist = conditions.every(isGuestlistEquals);
  const audienceShaped = conditions.length === 1 || logic === "any";
  if (!allGuestlist || !audienceShaped) return { kind: "custom" };

  const names = conditions
    .map((condition) =>
      condition.value.id
        ? guestlistNameById.get(condition.value.id)
        : undefined,
    )
    .filter((name): name is string => Boolean(name));
  // A referenced guestlist was deleted — fall back to custom so nothing is lost.
  if (names.length !== conditions.length) return { kind: "custom" };
  return { kind: "guestlists", names };
};

/** The existing supported condition for "shown to this guestlist". */
export const buildGuestlistAudienceConditions = (
  guestlistId: string,
): AudienceCondition[] => [
  {
    source: "guestlist",
    field: "id",
    operator: "equals",
    value: { kind: "id", id: guestlistId },
  },
];
