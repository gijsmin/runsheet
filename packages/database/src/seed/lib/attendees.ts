import type { Faker } from "@faker-js/faker";
import type { AttendeeStatus } from "../../index";

export type StatusWeights = ReadonlyArray<{
  value: AttendeeStatus;
  weight: number;
}>;

/** ~70% approved / 20% pending / 10% declined — a believable mid-build mix. */
export const ACTIVE_STATUS_WEIGHTS: StatusWeights = [
  { value: "approved", weight: 70 },
  { value: "pending", weight: 20 },
  { value: "declined", weight: 10 },
];

/** Archived events already happened — almost everyone was approved. */
export const ARCHIVED_STATUS_WEIGHTS: StatusWeights = [
  { value: "approved", weight: 92 },
  { value: "declined", weight: 8 },
];

/** Draft events are still being built — mostly pending. */
export const DRAFT_STATUS_WEIGHTS: StatusWeights = [
  { value: "pending", weight: 70 },
  { value: "approved", weight: 30 },
];

export const pickStatus = (
  faker: Faker,
  weights: StatusWeights,
): AttendeeStatus => faker.helpers.weightedArrayElement([...weights]);

/** A believable display name. */
export const attendeeName = (faker: Faker): string => faker.person.fullName();

/** A deterministic, unique, lowercased example.com email derived from the name. */
export const uniqueEmail = (
  name: string,
  index: number,
  used: Set<string>,
): string => {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z\s]/g, "")
      .trim()
      .split(/\s+/)
      .join(".") || "guest";
  let email = `${base}@example.com`;
  if (used.has(email)) email = `${base}.${index}@example.com`;
  used.add(email);
  return email;
};

/**
 * Which of an event's dates an attendee attends, by guestlist role. Crew &
 * volunteers cover the whole run; artists & guests skew to show days; single-
 * and zero-date events are trivial. `forceAll` pins the showcase attendees to
 * every date so their demo assignments stay valid.
 */
export const pickDateRefs = (
  faker: Faker,
  args: {
    allRefs: readonly string[];
    showRefs: readonly string[];
    role: string;
    forceAll: boolean;
  },
): string[] => {
  const { allRefs, showRefs, role, forceAll } = args;
  if (allRefs.length <= 1) return [...allRefs];
  if (forceAll) return [...allRefs];
  const shows = showRefs.length > 0 ? showRefs : allRefs;
  switch (role) {
    case "crew":
      return [...allRefs];
    case "volunteers":
      return faker.datatype.boolean({ probability: 0.3 })
        ? [...shows]
        : [...allRefs];
    case "artists":
      return faker.datatype.boolean({ probability: 0.2 })
        ? [faker.helpers.arrayElement([...shows])]
        : [...shows];
    default:
      return faker.datatype.boolean({ probability: 0.6 })
        ? [...shows]
        : [faker.helpers.arrayElement([...shows])];
  }
};
