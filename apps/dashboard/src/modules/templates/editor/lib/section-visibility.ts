import { hashSeed } from "@runsheet/ui/lib/seed";
import type { Condition, ConditionalAttrs } from "@runsheet/validation";
import type {
  ConditionSourceGroup,
  ConditionValueOption,
} from "../registries/template-condition-catalog";

/** A stable, vivid dot colour derived from a guestlist id — the per-guestlist
 *  colour cue used by the audience picker, the card visibility chip, and the
 *  mobile sheets. */
export const guestlistDotColor = (seed: string): string =>
  `oklch(0.65 0.2 ${hashSeed(seed) % 360})`;

/**
 * The simplified, right-panel audience model layered over the persisted
 * `section.attrs.visibility` (the full condition grammar). "Everyone" = no rule;
 * "guestlists" = a `guestlist.id equals` rule (single, or `any` of several);
 * anything else is "custom" and is edited in the custom-visibility dialog.
 */
export type Audience =
  | { kind: "everyone" }
  | { kind: "guestlists"; ids: string[] }
  | { kind: "custom" };

/** The guestlist options (id → name) from the resolved condition catalog. */
export const getGuestlistOptions = (
  catalog: ConditionSourceGroup[],
): ConditionValueOption[] => {
  const group = catalog.find((entry) => entry.source === "guestlist");
  const field = group?.fields.find((candidate) => candidate.field === "id");
  return field?.valueOptions ?? [];
};

const isGuestlistEquals = (condition: Condition): boolean =>
  condition.source === "guestlist" &&
  condition.field === "id" &&
  condition.operator === "equals" &&
  condition.value.kind === "id";

/** Reads a section's visibility into the simplified audience model. */
export const readAudience = (
  visibility: ConditionalAttrs | undefined,
): Audience => {
  if (!visibility || visibility.conditions.length === 0) {
    return { kind: "everyone" };
  }
  const showMode = (visibility.mode ?? "show") === "show";
  const allGuestlists = visibility.conditions.every(isGuestlistEquals);
  const logicOk =
    visibility.conditions.length === 1 || visibility.logic === "any";
  if (showMode && allGuestlists && logicOk) {
    const ids = visibility.conditions.flatMap((condition) =>
      condition.value.kind === "id" ? [condition.value.id] : [],
    );
    return { kind: "guestlists", ids };
  }
  return { kind: "custom" };
};

/** Builds a `guestlist.id` visibility rule (undefined = "everyone"). */
export const buildGuestlistVisibility = (
  ids: string[],
): ConditionalAttrs | undefined => {
  if (ids.length === 0) return undefined;
  return {
    version: 1,
    mode: "show",
    logic: "any",
    conditions: ids.map((id) => ({
      source: "guestlist",
      field: "id",
      operator: "equals",
      value: { kind: "id", id },
    })),
  };
};

/** Resolves guestlist ids to their names (falling back to the id if unknown). */
export const audienceNames = (
  ids: string[],
  options: ConditionValueOption[],
): string[] =>
  ids.map((id) => options.find((option) => option.value === id)?.label ?? id);

/** Joins names with an Oxford-free conjunction: "A", "A and B", "A, B and C". */
export const joinNames = (names: string[]): string => {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};
