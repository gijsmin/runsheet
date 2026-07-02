import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import {
  CreateAttendeePage,
  type CreateAttendeePageProps,
  type CreatedAttendee,
} from "@/modules/attendees/components/create-attendee-page/create-attendee-page";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  cellKey,
  DEFAULT_COLUMN_KEY,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const NOW = "2026-05-20T10:00:00.000Z";

const ALL_ATTENDEE_PERMISSIONS = [
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "item.view",
  "item.assign",
];

const field = (
  overrides: Partial<CustomFieldRecord> &
    Pick<CustomFieldRecord, "id" | "label">,
): CustomFieldRecord => ({
  key: overrides.id,
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});

// Sticky quick fields + optional chips. Non-required so "Required fields" reads
// Complete once the identity is filled (matches the screenshot's ready state).
const ACTIVE_FIELDS: CustomFieldRecord[] = [
  field({ id: "f_company", label: "Company", sticky: true, sortOrder: 0 }),
  field({ id: "f_role", label: "Role", sticky: true, sortOrder: 1 }),
  field({
    id: "f_arrival",
    label: "Arrival day",
    type: "SELECT",
    sticky: true,
    sortOrder: 2,
    options: [
      { value: "fri", label: "Friday", sortOrder: 0 },
      { value: "sat", label: "Saturday", sortOrder: 1 },
      { value: "sun", label: "Sunday", sortOrder: 2 },
    ],
  }),
  field({ id: "f_diet", label: "Dietary notes", sticky: true, sortOrder: 3 }),
  field({ id: "f_phone", label: "Phone", type: "PHONE", sortOrder: 4 }),
  field({ id: "f_pronouns", label: "Pronouns", sortOrder: 5 }),
  field({ id: "f_tshirt", label: "T-shirt size", sortOrder: 6 }),
  field({ id: "f_emergency", label: "Emergency contact", sortOrder: 7 }),
  field({ id: "f_booking", label: "Booking ref", sortOrder: 8 }),
];

const GUESTLISTS = [
  { id: "gl_guests", name: "Guests" },
  { id: "gl_crew", name: "Crew" },
  { id: "gl_press", name: "Press" },
];

const FRI: EventDateOption = {
  id: "ed_fri",
  label: "Fri Jun 19",
  weekday: "FRI",
  dayLabel: "19 Jun",
};
const SAT: EventDateOption = {
  id: "ed_sat",
  label: "Sat Jun 20",
  weekday: "SAT",
  dayLabel: "20 Jun",
  isShowDay: true,
};
const SUN: EventDateOption = {
  id: "ed_sun",
  label: "Sun Jun 21",
  weekday: "SUN",
  dayLabel: "21 Jun",
  isShowDay: true,
};
const EVENT_DATES = [FRI, SAT, SUN];

// The screenshot catalogue: default credentials/merch + date-specific access/vouchers.
// `sortOrder` is the configured item order the matrix renders rows in (flat, no
// category grouping) — authored here to cluster by category like a real config.
const ELIGIBLE_ITEMS: CreateAttendeePageProps["eligibleItems"] = [
  {
    id: "item_vip",
    name: "VIP credential",
    category: "Credential",
    icon: "badge",
    color: "#4F5BC4",
    sortOrder: 0,
    supportsDates: false,
    dates: [],
  },
  {
    id: "item_photo",
    name: "Photo Pass",
    category: "Credential",
    icon: "eye",
    color: "#6B7280",
    sortOrder: 1,
    supportsDates: false,
    dates: [],
  },
  {
    id: "item_backstage",
    name: "Backstage Wristband",
    category: "Access",
    icon: "ticket",
    color: "#3772D6",
    sortOrder: 2,
    supportsDates: true,
    dates: [SAT, SUN],
  },
  {
    id: "item_buildup",
    name: "Build-up Wristband",
    category: "Access",
    icon: "ticket",
    color: "#3772D6",
    sortOrder: 3,
    supportsDates: true,
    dates: [FRI, SAT, SUN],
  },
  {
    id: "item_meal",
    name: "Meal Voucher",
    category: "Voucher",
    icon: "utensils",
    color: "#16A34A",
    sortOrder: 4,
    supportsDates: true,
    dates: [SAT, SUN],
  },
  {
    id: "item_drink",
    name: "Drink Token",
    category: "Voucher",
    icon: "cup-soda",
    color: "#16A34A",
    sortOrder: 5,
    supportsDates: true,
    dates: [SAT, SUN],
  },
  {
    id: "item_merch",
    name: "Artist Merch Pack",
    category: "Merch",
    icon: "shirt",
    color: "#9333EA",
    sortOrder: 6,
    supportsDates: false,
    dates: [],
  },
];

const DEFAULT_ITEMS = ELIGIBLE_ITEMS.filter((item) => !item.supportsDates);

const RELATED_CANDIDATES = [
  { id: "att_marcus", name: "Marcus Brandt", displayId: "CRW-1249" },
  { id: "att_priya", name: "Priya Nair", displayId: "PRS-204" },
];

// VIP 1 + Backstage 2/4 + Meal 2/3 = 3 items · 12 units (the screenshot totals).
const SCREENSHOT_QUANTITIES = new Map<string, number>([
  [cellKey("item_vip", DEFAULT_COLUMN_KEY), 1],
  [cellKey("item_backstage", "ed_sat"), 2],
  [cellKey("item_backstage", "ed_sun"), 4],
  [cellKey("item_meal", "ed_sat"), 2],
  [cellKey("item_meal", "ed_sun"), 3],
]);

const CREATED: CreatedAttendee = {
  id: "att_new",
  displayId: "GUE-1",
  guestlist: { slug: "guests" },
};

const meta = {
  title: "Dashboard/Attendees/CreateAttendeePage",
  component: CreateAttendeePage,
  args: {
    eventName: "Mainstage Fest 2026",
    guestlists: GUESTLISTS,
    selectedGuestlistId: "gl_guests",
    guestlistName: "Guests",
    activeFields: ACTIVE_FIELDS,
    eventDateOptions: EVENT_DATES,
    selectedEventDateIds: ["ed_sat", "ed_sun"],
    onSelectEventDates: fn(),
    eligibleItems: ELIGIBLE_ITEMS,
    relatedCandidates: RELATED_CANDIDATES,
    permissions: getAttendeePermissions(ALL_ATTENDEE_PERMISSIONS),
    backLabel: "Back to Guests",
    createAttendee: fn(async () => CREATED),
    assignItem: fn(async () => ({})),
    addRelatedAttendee: fn(async () => ({})),
    createAttendeeRemark: fn(async () => ({})),
    onSelectGuestlist: fn(),
    onBack: fn(),
    onCancel: fn(),
    onCreated: fn(),
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="flex h-[960px] w-full min-h-0 flex-col">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
    app: {
      route: "/demo/events/mainstage-fest-2026/attendees/guests/new",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
} satisfies Meta<typeof CreateAttendeePage>;

export default meta;

type Story = StoryObj<typeof meta>;

const FORBIDDEN_COPY = [
  /General/,
  /Whole event/,
  /All attendee dates/,
  /Save draft/,
  /autosaves/,
];

/** The screenshot scenario: identity filled, Sat+Sun selected, the populated matrix. */
export const Default: Story = {
  args: {
    initialName: "Lina Brandt",
    initialEmail: "lina@harderagency.de",
    initialQuantities: SCREENSHOT_QUANTITIES,
    initialRelations: [
      {
        tempId: "rel_marcus",
        relatedAttendeeId: "att_marcus",
        name: "Marcus Brandt",
        displayId: "CRW-1249",
        relationType: "plus_one",
      },
    ],
  },
  play: async ({ canvas }) => {
    // Totals reflect only nonzero, available, selected-date cells. The figure
    // shows in both the section meta and the draft summary, so expect ≥1.
    const totals = canvas.getAllByText("3 items · 12 units");
    expect(totals.length).toBeGreaterThan(0);
    await expect(totals[0]).toBeVisible();
    // Ready to create with valid identity + selected dates.
    await expect(canvas.getByText("Ready to create")).toBeVisible();
    await expect(
      canvas.getAllByRole("button", { name: "Create attendee" })[0],
    ).toBeEnabled();
    // Multi-date: the Attending dates section is shown and the matrix carries the
    // EVENT (No date) column alongside the selected date columns.
    expect(canvas.getAllByText("Attending dates").length).toBeGreaterThan(0);
    expect(canvas.getAllByText("No date").length).toBeGreaterThan(0);
    // Selected attendee dates appear as table columns.
    expect(canvas.getAllByText("SAT").length).toBeGreaterThan(0);
    expect(canvas.getAllByText("SUN").length).toBeGreaterThan(0);
    // Show days (Sat + Sun) carry the distinguishing show-day header treatment.
    expect(canvas.getAllByTitle("Show day").length).toBeGreaterThan(0);
    // No category group rows: category/scope render as a per-row metadata line
    // (e.g. "Access · Date-specific", "Credential · Event") instead.
    expect(
      canvas.getAllByText("Access · Date-specific").length,
    ).toBeGreaterThan(0);
    expect(canvas.getAllByText("Credential · Event").length).toBeGreaterThan(0);
    // None of the banned copy is present.
    for (const pattern of FORBIDDEN_COPY) {
      expect(canvas.queryByText(pattern)).toBeNull();
    }
  },
};

/** Date-less event: no dates section, the matrix is Item + Default only. */
export const NoDates: Story = {
  args: {
    eventDateOptions: [],
    selectedEventDateIds: [],
    eligibleItems: DEFAULT_ITEMS,
    initialName: "Lina Brandt",
  },
  play: async ({ canvas }) => {
    // No multi-date selector → no Select all control.
    expect(canvas.queryByRole("button", { name: "Select all" })).toBeNull();
    await expect(
      canvas.getAllByRole("button", { name: "Create attendee" })[0],
    ).toBeEnabled();
  },
};

/** Single-date event: no date selection anywhere; the matrix is one Quantity column. */
export const SingleDate: Story = {
  args: {
    eventDateOptions: [SAT],
    selectedEventDateIds: ["ed_sat"],
    eligibleItems: ELIGIBLE_ITEMS.filter(
      (item) => !item.supportsDates || item.id !== "item_buildup",
    ),
    initialName: "Lina Brandt",
  },
  play: async ({ canvas }) => {
    // Date selection is hidden everywhere — no Attending dates section and no
    // draft-summary date row (the attendee implicitly attends the one date).
    expect(canvas.queryByText("Attending dates")).toBeNull();
    expect(canvas.queryByRole("button", { name: "Select all" })).toBeNull();
    // The matrix collapses to a single Quantity column: no EVENT/No date split,
    // no date column header.
    expect(canvas.getAllByText("Quantity").length).toBeGreaterThan(0);
    expect(canvas.queryByText("No date")).toBeNull();
    expect(canvas.queryByText("SAT")).toBeNull();
    await expect(
      canvas.getAllByRole("button", { name: "Create attendee" })[0],
    ).toBeEnabled();
  },
};

/** Many dates selected: several date columns; the table scrolls horizontally. */
export const ManySelectedDates: Story = {
  args: {
    eventDateOptions: [
      { id: "d1", label: "Wed Jun 17", weekday: "WED", dayLabel: "17 Jun" },
      { id: "d2", label: "Thu Jun 18", weekday: "THU", dayLabel: "18 Jun" },
      FRI,
      SAT,
      SUN,
    ],
    selectedEventDateIds: ["d2", "ed_fri", "ed_sat", "ed_sun"],
    eligibleItems: [
      ELIGIBLE_ITEMS[0],
      {
        id: "item_allweek",
        name: "Crew Wristband",
        category: "Access",
        icon: "ticket",
        color: "#3772D6",
        sortOrder: 1,
        supportsDates: true,
        dates: [
          { id: "d1", label: "Wed Jun 17", weekday: "WED", dayLabel: "17 Jun" },
          { id: "d2", label: "Thu Jun 18", weekday: "THU", dayLabel: "18 Jun" },
          FRI,
          SAT,
          SUN,
        ],
      },
    ].filter((item): item is NonNullable<typeof item> => item != null),
    initialName: "Lina Brandt",
  },
};

/** Invalid draft: empty name + a multi-date event with no dates picked. */
export const ValidationErrors: Story = {
  args: {
    selectedEventDateIds: [],
    eligibleItems: DEFAULT_ITEMS,
    initialName: "",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("button", { name: "Create attendee" })[0],
    ).toBeDisabled();
    await expect(canvas.getByText("Enter a name.")).toBeVisible();
    await expect(
      canvas.getByText("Select at least one attending date."),
    ).toBeVisible();
    // Typing a name does not alone enable create (dates still required).
    await userEvent.type(canvas.getByPlaceholderText("Full name"), "Lina");
    await expect(
      canvas.getAllByRole("button", { name: "Create attendee" })[0],
    ).toBeDisabled();
  },
};
