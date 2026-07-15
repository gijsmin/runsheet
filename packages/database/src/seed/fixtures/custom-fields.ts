import type { CustomFieldBlueprint } from "../lib/blueprint";

const DIETARY = [
  "No restrictions",
  "Vegetarian",
  "Vegan",
  "Halal",
  "Kosher",
  "Gluten-free",
] as const;

const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

/** Shared custom fields applied to every guestlist of an event. */
export const baseCustomFields: readonly CustomFieldBlueprint[] = [
  {
    key: "company",
    label: "Company",
    type: "text",
    sticky: true,
    portalEditable: true,
    fill: (f) => f.company.name(),
  },
  {
    key: "role",
    label: "Role",
    type: "text",
    sticky: true,
    fill: (f) => f.person.jobTitle(),
  },
  {
    key: "dietary",
    label: "Dietary",
    type: "select",
    options: DIETARY,
    fill: (f) => f.helpers.arrayElement([...DIETARY]),
  },
  {
    key: "tshirt_size",
    label: "T-shirt size",
    type: "select",
    options: TSHIRT_SIZES,
    fill: (f) => f.helpers.arrayElement([...TSHIRT_SIZES]),
  },
  {
    key: "arrival",
    label: "Arrival",
    type: "date",
    fill: (f) => isoDate(f.date.soon({ days: 40 })),
  },
];

/** Crew-only extra field. */
export const crewExtraFields: readonly CustomFieldBlueprint[] = [
  {
    key: "radio_channel",
    label: "Radio channel",
    type: "number",
    fill: (f) => f.number.int({ min: 1, max: 8 }),
  },
];

/** Artist-only extra fields. */
export const artistExtraFields: readonly CustomFieldBlueprint[] = [
  {
    key: "stage_name",
    label: "Stage name",
    type: "text",
    fill: (f) => f.music.artist(),
  },
  {
    key: "rider_notes",
    label: "Rider notes",
    type: "long_text",
    fillRate: 0.5,
    fill: (f) => f.lorem.sentence(),
  },
];

/** Press-only extra field. */
export const pressExtraFields: readonly CustomFieldBlueprint[] = [
  {
    key: "outlet",
    label: "Outlet",
    type: "text",
    fill: (f) => f.company.name(),
  },
];

const NORTHSIDE_CREW_ACCESS = [
  "General",
  "Bar",
  "Backstage",
  "Rigging",
  "Production yard",
] as const;

const NORTHSIDE_GUEST_ACCESS = ["General", "Bar"] as const;

/** Northside crew fields (mobile demo): role, access zones, arrival time. */
export const northsideCrewFields: readonly CustomFieldBlueprint[] = [
  {
    key: "role",
    label: "Role",
    type: "text",
    fill: (f) => f.person.jobTitle(),
  },
  {
    key: "access",
    label: "Access",
    type: "multi_select",
    options: NORTHSIDE_CREW_ACCESS,
    fill: (f) =>
      f.helpers.arrayElements([...NORTHSIDE_CREW_ACCESS], { min: 1, max: 2 }),
  },
  {
    key: "arrival",
    label: "Arrival",
    type: "text",
    fillRate: 0.6,
    fill: (f) =>
      `${String(f.number.int({ min: 6, max: 11 })).padStart(2, "0")}:${f.helpers.arrayElement(["00", "15", "30", "45"])}`,
  },
];

/** Northside guest fields (mobile demo): inviter, access zones, plus-one. */
export const northsideGuestFields: readonly CustomFieldBlueprint[] = [
  {
    key: "invited_by",
    label: "Invited by",
    type: "text",
    fill: (f) => f.person.fullName(),
  },
  {
    key: "access",
    label: "Access",
    type: "multi_select",
    options: NORTHSIDE_GUEST_ACCESS,
    fill: (f) =>
      f.helpers.arrayElements([...NORTHSIDE_GUEST_ACCESS], { min: 1, max: 2 }),
  },
  {
    key: "plus_one",
    label: "Plus one",
    type: "checkbox",
    fill: (f) => f.datatype.boolean(),
  },
];
