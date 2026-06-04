import type {
  CustomFieldOption,
  CustomFieldType,
  Repositories,
} from "@runsheet/database";
import type { SeededGuestlist } from "./guestlists";

type SeedCustomFieldFixture = {
  key: string;
  label: string;
  type: CustomFieldType;
  required?: boolean;
  sticky?: boolean;
  portalEditable?: boolean;
  description?: string | null;
  options?: CustomFieldOption[];
};

/** Builds select options from labels (stable snake_case values). */
const options = (labels: readonly string[]): CustomFieldOption[] =>
  labels.map((label, sortOrder) => ({
    value: label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, ""),
    label,
    sortOrder,
  }));

/**
 * A representative custom-field set seeded onto every guestlist so the attendee
 * Overview "Details" grid is populated out of the box (text + select + date
 * types, and more than the visible limit so the "Show all fields" overflow is
 * exercised). Field VALUES are not seeded — each renders its empty "Add" state.
 */
const APP_SEED_CUSTOM_FIELDS: readonly SeedCustomFieldFixture[] = [
  {
    key: "company",
    label: "Company",
    type: "text",
    required: true,
    sticky: true,
    portalEditable: true,
    description: "Organisation the attendee represents.",
  },
  { key: "role", label: "Role", type: "text", sticky: true },
  {
    key: "dietary",
    label: "Dietary",
    type: "select",
    options: options([
      "No restrictions",
      "Vegetarian",
      "Vegan",
      "Halal",
      "Kosher",
    ]),
  },
  {
    key: "tshirt_size",
    label: "T-shirt size",
    type: "select",
    options: options(["XS", "S", "M", "L", "XL", "XXL"]),
  },
  { key: "arrival", label: "Arrival", type: "date" },
];

/**
 * Seeds the representative custom-field set onto every seeded guestlist so no
 * guestlist starts empty. Idempotent: skips a guestlist that already has any
 * custom field (configured or previously seeded), so reseeding never
 * duplicates and never clobbers manual edits.
 */
export const seedAppCustomFields = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    eventId: string;
    createdBy: string;
    guestlists: readonly SeededGuestlist[];
  },
): Promise<void> => {
  for (const { guestlist } of args.guestlists) {
    const existing = await repos.customFields.listForGuestlist({
      guestlistId: guestlist.id,
    });
    if (existing.length > 0) continue;

    for (const [sortOrder, fixture] of APP_SEED_CUSTOM_FIELDS.entries()) {
      await repos.customFields.create({
        workspaceId: args.workspaceId,
        eventId: args.eventId,
        guestlistId: guestlist.id,
        label: fixture.label,
        key: fixture.key,
        type: fixture.type,
        sortOrder,
        required: fixture.required ?? false,
        sticky: fixture.sticky ?? false,
        portalEditable: fixture.portalEditable ?? false,
        description: fixture.description ?? null,
        options: fixture.options,
        createdByUserId: args.createdBy,
        updatedByUserId: args.createdBy,
      });
    }
  }
};
