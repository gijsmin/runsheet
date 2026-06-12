import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type {
  AttendeeCreatePaneProps,
  CreatedAttendee,
} from "@/modules/attendees/components/attendee-create-pane/attendee-create-pane";
import { AttendeeCreatePane } from "@/modules/attendees/components/attendee-create-pane/attendee-create-pane";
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

// Quick fields (required/sticky) + optional fields (chips). Demo-only labels.
const ACTIVE_FIELDS: CustomFieldRecord[] = [
  field({ id: "f_company", label: "Company", required: true, sortOrder: 0 }),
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
  field({
    id: "f_diet",
    label: "Dietary notes",
    sticky: true,
    sortOrder: 3,
  }),
  field({ id: "f_phone", label: "Phone", type: "PHONE", sortOrder: 4 }),
  field({ id: "f_pronouns", label: "Pronouns", sortOrder: 5 }),
  field({
    id: "f_tshirt",
    label: "T-shirt size",
    type: "SELECT",
    sortOrder: 6,
    options: [
      { value: "s", label: "S", sortOrder: 0 },
      { value: "m", label: "M", sortOrder: 1 },
      { value: "l", label: "L", sortOrder: 2 },
    ],
  }),
  field({
    id: "f_emergency",
    label: "Emergency contact",
    sortOrder: 7,
  }),
  field({ id: "f_booking", label: "Booking ref", sortOrder: 8 }),
];

const GUESTLISTS = [
  { id: "gl_guests", name: "Guests" },
  { id: "gl_crew", name: "Crew" },
  { id: "gl_press", name: "Press" },
];

const ELIGIBLE_ITEMS: AttendeeCreatePaneProps["eligibleItems"] = [
  {
    id: "item_vip",
    name: "VIP credential",
    category: "Credential",
    icon: "star",
    color: "#4F5BC4",
    supportsDates: false,
    dates: [],
  },
  {
    id: "item_parking",
    name: "Parking pass",
    category: "Logistics",
    icon: "car",
    color: "#3772D6",
    supportsDates: false,
    dates: [],
  },
];

const RELATED_CANDIDATES: AttendeeCreatePaneProps["relatedCandidates"] = [
  { id: "att_marcus", name: "Marcus Brandt", displayId: "CRW-1249" },
  { id: "att_priya", name: "Priya Nair", displayId: "PRS-204" },
];

const EVENT_DATES: AttendeeCreatePaneProps["eventDateOptions"] = [
  { id: "ed_fri", label: "Fri Jun 19", weekday: "FRI", dayLabel: "19 Jun" },
  {
    id: "ed_sat",
    label: "Sat Jun 20",
    weekday: "SAT",
    dayLabel: "20 Jun",
    isShowDay: true,
  },
  {
    id: "ed_sun",
    label: "Sun Jun 21",
    weekday: "SUN",
    dayLabel: "21 Jun",
    isShowDay: true,
  },
];

const CREATED: CreatedAttendee = {
  id: "att_new",
  displayId: "GUE-1",
  guestlist: { slug: "guests" },
};

const meta = {
  title: "Dashboard/Attendees/AttendeeCreatePane",
  component: AttendeeCreatePane,
  args: {
    eventName: "Mainstage Fest 2026",
    guestlists: GUESTLISTS,
    selectedGuestlistId: "gl_guests",
    guestlistName: "Guests",
    activeFields: ACTIVE_FIELDS,
    eventDateOptions: EVENT_DATES,
    selectedEventDateIds: ["ed_sat"],
    onSelectEventDates: fn(),
    eligibleItems: ELIGIBLE_ITEMS,
    relatedCandidates: RELATED_CANDIDATES,
    permissions: getAttendeePermissions(ALL_ATTENDEE_PERMISSIONS),
    createAttendee: fn(async () => CREATED),
    assignItem: fn(async () => ({})),
    addRelatedAttendee: fn(async () => ({})),
    createAttendeeRemark: fn(async () => ({})),
    onSelectGuestlist: fn(),
    onClose: fn(),
    onCreated: fn(),
    onDraftChange: fn(),
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* Bounded-width column mirroring the real WorkspaceSide pane so the
            body scrolls and the footer pins. */}
        <div className="flex h-[760px] w-[44.5rem] min-h-0 flex-col border-border-1 border-l">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
    app: {
      route: "/demo/events/mainstage-fest-2026/attendees/guests",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
} satisfies Meta<typeof AttendeeCreatePane>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Empty create pane: the primary action is disabled until a name is entered. */
export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Create attendee" }),
    ).toBeDisabled();
  },
};

/** Required name filled → the primary action enables. */
export const NameFilled: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByPlaceholderText("Full name"),
      "Lina Brandt",
    );
    await expect(
      canvas.getByRole("button", { name: "Create attendee" }),
    ).toBeEnabled();
  },
};

/** Internal note focused → expands and reveals the workspace-only helper. */
export const NoteFocused: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByPlaceholderText("Add internal note…"));
    await expect(
      canvas.getByText("Only your workspace team can see internal notes."),
    ).toBeVisible();
  },
};

/** Staged assigned-item and related-attendee rows (the design's populated pane). */
export const WithStagedRows: Story = {
  args: {
    initialItems: [
      {
        tempId: "staged_vip",
        itemId: "item_vip",
        name: "VIP credential",
        category: "Credential",
        icon: "star",
        color: "#4F5BC4",
        eventDateId: null,
        eventDateLabel: null,
        quantity: 1,
      },
    ],
    initialRelations: [
      {
        tempId: "staged_marcus",
        relatedAttendeeId: "att_marcus",
        name: "Marcus Brandt",
        displayId: "CRW-1249",
        relationType: "plus_one",
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("VIP credential")).toBeVisible();
    await expect(canvas.getByText("Marcus Brandt")).toBeVisible();
  },
};

/** Narrow viewport (320px): the pane fills the mobile detail width. */
export const MobileNarrow: Story = {
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="flex h-[760px] min-h-0 flex-col">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    viewport: { defaultViewport: "mobileSm" },
  },
};
