import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { AttendeeDetailDrawerProps } from "@/modules/attendees/components/attendee-detail-drawer";
import { AttendeeDetailDrawer } from "@/modules/attendees/components/attendee-detail-drawer";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

const NOW = "2026-05-20T10:00:00.000Z";

const ALL_ATTENDEE_PERMISSIONS = [
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.delete",
  "attendee.restore",
  "attendee.approve",
  "attendee.decline",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
  "event.activity.view",
  "item.assign",
];

const COMPANY_FIELD: CustomFieldRecord = {
  id: "field_company",
  label: "Company",
  type: "TEXT",
  required: true,
  sticky: true,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: NOW,
  updatedAt: NOW,
};

const ROLE_FIELD: CustomFieldRecord = {
  id: "field_role",
  label: "Role",
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder: 1,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: NOW,
  updatedAt: NOW,
};

const DIET_FIELD: CustomFieldRecord = {
  id: "field_diet",
  label: "Dietary",
  type: "SELECT",
  required: false,
  sticky: false,
  sortOrder: 2,
  description: null,
  options: [
    { value: "none", label: "No restrictions", sortOrder: 0 },
    { value: "vegetarian", label: "Vegetarian", sortOrder: 1 },
    { value: "vegan", label: "Vegan", sortOrder: 2 },
  ],
  defaultValue: null,
  status: "ACTIVE",
  createdAt: NOW,
  updatedAt: NOW,
};

/** ACTIVE custom fields of the attendee's current guestlist. */
const ACTIVE_FIELDS: CustomFieldRecord[] = [
  COMPANY_FIELD,
  ROLE_FIELD,
  DIET_FIELD,
];

const makeAttendee = (
  overrides: Partial<AttendeeDetailRecord> = {},
): AttendeeDetailRecord => ({
  id: "att_1",
  displayId: "CRW-1248",
  displayNumber: 1248,
  name: "Lina Brandt",
  status: "PENDING",
  email: "lina@mainstage.co",
  source: "INTERNAL",
  createdAt: NOW,
  updatedAt: NOW,
  event: { id: "event_1" },
  guestlist: {
    id: "gl_crew",
    name: "Mainstage Crew",
    slug: "mainstage-crew",
    color: "#5E6AD2",
    codePrefix: "CRW",
    status: "ACTIVE",
  },
  customFieldValues: [
    {
      id: "val_company",
      value: "Mainstage GmbH",
      customField: COMPANY_FIELD,
    },
    {
      id: "val_role",
      value: "Stage Manager",
      customField: ROLE_FIELD,
    },
    {
      id: "val_diet",
      value: "vegetarian",
      customField: DIET_FIELD,
    },
  ],
  remarks: [],
  relatedAttendees: [],
  assignedItems: [],
  ...overrides,
});

const GUESTLISTS = [
  { id: "gl_crew", name: "Mainstage Crew" },
  { id: "gl_press", name: "Press" },
  { id: "gl_vip", name: "Sponsors" },
];

const okMutation = () => Promise.resolve({});

const MUTATIONS = {
  createAttendee: okMutation,
  updateAttendee: okMutation,
  approveAttendee: okMutation,
  declineAttendee: okMutation,
  changeAttendeeGuestlist: okMutation,
  deleteAttendee: okMutation,
  restoreAttendee: okMutation,
  setAttendeeCustomFieldValues: okMutation,
} as unknown as AttendeeDetailDrawerProps["mutations"];

const ASSIGNED_ITEM_MUTATIONS = {
  assignItem: okMutation,
  removeAssignedItem: okMutation,
} as unknown as AttendeeDetailDrawerProps["assignedItemMutations"];

const REMARK_MUTATIONS = {
  createAttendeeRemark: okMutation,
  updateAttendeeRemark: okMutation,
  deleteAttendeeRemark: okMutation,
} as unknown as AttendeeDetailDrawerProps["remarkMutations"];

const RELATED_MUTATIONS = {
  addRelatedAttendee: okMutation,
  removeRelatedAttendee: okMutation,
} as unknown as AttendeeDetailDrawerProps["relatedMutations"];

const ELIGIBLE_ITEMS: AttendeeDetailDrawerProps["eligibleItems"] = [
  { id: "item_lanyard", name: "Crew Lanyard", supportsDates: false, dates: [] },
  { id: "item_meal", name: "Meal Voucher", supportsDates: false, dates: [] },
];

const EVENT_DATES: AttendeeDetailDrawerProps["eventDates"] = [
  { id: "date_1", label: "Fri, May 22" },
  { id: "date_2", label: "Sat, May 23" },
];

const COUNTED_ASSIGNED_ITEMS: AttendeeDetailRecord["assignedItems"] = [
  {
    id: "assigned_lanyard",
    status: "APPROVED",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: { id: "user_jules", firstName: "Jules", lastName: "Renard" },
    item: {
      id: "item_lanyard",
      name: "Crew Lanyard",
      description: null,
      category: "ACCESS",
      color: "#5E6AD2",
      icon: "badge",
      status: "ACTIVE",
    },
    eventDate: null,
  },
  {
    id: "assigned_meal",
    status: "APPROVED",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: null,
    item: {
      id: "item_meal",
      name: "Meal Voucher",
      description: null,
      category: "VOUCHER",
      color: "#15824B",
      icon: "ticket",
      status: "ACTIVE",
    },
    eventDate: null,
  },
  {
    id: "assigned_parking",
    status: "APPROVED",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: null,
    item: {
      id: "item_parking",
      name: "Parking",
      description: null,
      category: "LOGISTICS",
      color: "#3772D6",
      icon: "car",
      status: "ACTIVE",
    },
    eventDate: null,
  },
];

const COUNTED_REMARKS: AttendeeDetailRecord["remarks"] = [
  {
    id: "note_ops",
    body: "Needs early load-in access.",
    createdBy: {
      id: "user_ops",
      email: "ops@example.com",
      firstName: "D.",
      lastName: "Park",
      language: "EN",
      timezone: "Europe/Berlin",
      emailVerifiedAt: NOW,
      googleIdentity: null,
      avatar: null,
      pendingEmailChange: null,
    },
    createdByTitle: "Credentials",
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: "note_arrival",
    body: "Parking team has been briefed to meet Lina at the north gate.",
    createdBy: {
      id: "user_guest",
      email: "guest@example.com",
      firstName: "Sam",
      lastName: "Lee",
      language: "EN",
      timezone: "Europe/Berlin",
      emailVerifiedAt: NOW,
      googleIdentity: null,
      avatar: null,
      pendingEmailChange: null,
    },
    createdByTitle: "Production",
    createdAt: "2026-05-20T08:45:00.000Z",
    updatedAt: "2026-05-20T09:00:00.000Z",
  },
];

const RELATED_CANDIDATES: AttendeeDetailDrawerProps["relatedCandidates"] = [
  { id: "att_2", name: "Marko Vidic", displayId: "CRW-1310" },
  { id: "att_3", name: "Priya Nair", displayId: "PRS-204" },
];

const EMPTY_ACTIVITY: AttendeeDetailDrawerProps["activity"] = {
  rows: [],
  totalCount: 0,
  fetching: false,
  loadingMore: false,
  error: null,
  hasNextPage: false,
  loadMore: fn(),
  refetch: fn(),
};

const SAMPLE_ACTIVITY_ROWS: AttendeeDetailDrawerProps["activity"]["rows"] = [
  {
    id: "act_approved",
    type: "attendee.approved",
    summary: "Lina Brandt",
    actorLabel: "D. Park",
    actorType: "USER",
    actorUserId: null,
    actorUser: null,
    eventId: "event_1",
    event: {
      id: "event_1",
      slug: "mainstage-fest-2026",
      name: "Mainstage Fest",
    },
    targetType: "attendee",
    targetId: "att_1",
    targetAttendee: null,
    metadata: {},
    createdAt: "2026-05-20T10:15:00.000Z",
  },
  {
    id: "act_item",
    type: "assigned_item.created",
    summary: "Lina Brandt",
    actorLabel: "System",
    actorType: "SYSTEM",
    actorUserId: null,
    actorUser: null,
    eventId: "event_1",
    event: {
      id: "event_1",
      slug: "mainstage-fest-2026",
      name: "Mainstage Fest",
    },
    targetType: "assigned_item",
    targetId: "assigned_lanyard",
    targetAttendee: null,
    metadata: {},
    createdAt: "2026-05-20T09:40:00.000Z",
  },
  {
    id: "act_note",
    type: "attendee.remark_added",
    summary: "Lina Brandt",
    actorLabel: "Sam Lee",
    actorType: "USER",
    actorUserId: null,
    actorUser: null,
    eventId: "event_1",
    event: {
      id: "event_1",
      slug: "mainstage-fest-2026",
      name: "Mainstage Fest",
    },
    targetType: "attendee_note",
    targetId: "note_ops",
    targetAttendee: null,
    metadata: {},
    createdAt: "2026-05-20T08:45:00.000Z",
  },
];

// ── Design-reference dataset (mirrors docs/designs/attendees/items) ──────────
/** Submitted-Jun-14 stamp so the decision bar reads "Submitted Jun 14". */
const DESIGN_NOW = "2026-06-14T10:00:00.000Z";

type AssignedItemCategory =
  AttendeeDetailRecord["assignedItems"][number]["item"]["category"];
type AssignedEventDate =
  AttendeeDetailRecord["assignedItems"][number]["eventDate"];

/** `count` copies (= `count` source rows) of one item × date design group. */
const designItem = (args: {
  id: string;
  name: string;
  category: AssignedItemCategory;
  color: string;
  icon: string;
  description: string;
  status?: "APPROVED" | "PENDING";
  count?: number;
  date?: AssignedEventDate;
}): AttendeeDetailRecord["assignedItems"] =>
  Array.from({ length: args.count ?? 1 }, (_, index) => ({
    id: `${args.id}_${index + 1}`,
    status: args.status ?? "APPROVED",
    createdAt: DESIGN_NOW,
    updatedAt: DESIGN_NOW,
    createdBy: { id: "user_jules", firstName: "Jules", lastName: "Renard" },
    item: {
      id: args.id.replace(/^assigned_/, "item_"),
      name: args.name,
      description: args.description,
      category: args.category,
      color: args.color,
      icon: args.icon,
      status: "ACTIVE",
    },
    eventDate: args.date ?? null,
  }));

const SAT: AssignedEventDate = {
  id: "date_sat",
  name: "Sat Jun 20",
  startsAt: "2026-06-20T12:00:00.000Z",
  endsAt: "2026-06-20T23:00:00.000Z",
  isShowDay: true,
};
const SUN: AssignedEventDate = {
  id: "date_sun",
  name: "Sun Jun 21",
  startsAt: "2026-06-21T12:00:00.000Z",
  endsAt: "2026-06-21T23:00:00.000Z",
  isShowDay: true,
};
const WEEKEND: AssignedEventDate = {
  id: "date_weekend",
  name: "Weekend",
  startsAt: "2026-06-20T12:00:00.000Z",
  endsAt: "2026-06-21T23:00:00.000Z",
  isShowDay: true,
};

/**
 * The items-tab design set: 6 item×date groups, 9 total copies, 1 pending
 * (VIP Wristband) — "6 assigned items · 9 total assigned · 1 pending review".
 * Categories use the real `ItemCategory` enum (humanized to Access/Logistics/
 * Voucher in the sub-line); the design's free-form "Wristband/Ticket/Meal"
 * labels live in the standalone AssignedItems mock.
 */
const DESIGN_ASSIGNED_ITEMS: AttendeeDetailRecord["assignedItems"] = [
  ...designItem({
    id: "assigned_backstage",
    name: "Backstage Wristband",
    category: "ACCESS",
    color: "#8B5CF6",
    icon: "wristband",
    description: "Backstage A",
    date: SAT,
  }),
  ...designItem({
    id: "assigned_vip",
    name: "VIP Wristband",
    category: "ACCESS",
    color: "#8B5CF6",
    icon: "wristband",
    description: "VIP area",
    status: "PENDING",
    date: SUN,
  }),
  ...designItem({
    id: "assigned_ticket",
    name: "Weekend Ticket",
    category: "ACCESS",
    color: "#2F80ED",
    icon: "ticket",
    description: "General Admission",
    count: 2,
    date: WEEKEND,
  }),
  ...designItem({
    id: "assigned_parking",
    name: "Weekend Parking Ticket",
    category: "LOGISTICS",
    color: "#1A5FBF",
    icon: "parking",
    description: "Lot A",
    date: WEEKEND,
  }),
  ...designItem({
    id: "assigned_meal_sat",
    name: "Meal voucher",
    category: "VOUCHER",
    color: "#00B86C",
    icon: "meal",
    description: "Catering deck",
    count: 2,
    date: SAT,
  }),
  ...designItem({
    id: "assigned_meal_sun",
    name: "Meal voucher",
    category: "VOUCHER",
    color: "#00B86C",
    icon: "meal",
    description: "Catering deck",
    count: 2,
    date: SUN,
  }),
];

const DESIGN_RELATED: AttendeeDetailRecord["relatedAttendees"] = [
  {
    id: "rel_marcus",
    relationType: "brother",
    attendee: {
      id: "att_marcus",
      name: "Marcus Brandt",
      displayId: "CRW-1249",
      displayNumber: 1249,
      email: "marcus@mainstage.co",
      status: "PENDING",
      createdAt: DESIGN_NOW,
      guestlist: {
        id: "gl_crew",
        name: "Mainstage Crew",
        slug: "mainstage-crew",
        color: "#5E6AD2",
        codePrefix: "CRW",
      },
    },
  },
];

/**
 * Attendee whose identity, related link, submitted date, and assigned items
 * mirror the items-tab / overview-tab design references (Lina Brandt · AT-1248 ·
 * Stage Manager, 1 pending item → "1 item pending review · Submitted Jun 14").
 * Role is listed before Company so the header subtitle resolves to the role.
 */
const makeDesignAttendee = (
  overrides: Partial<AttendeeDetailRecord> = {},
): AttendeeDetailRecord =>
  makeAttendee({
    displayId: "AT-1248",
    createdAt: DESIGN_NOW,
    updatedAt: DESIGN_NOW,
    // Role first so the header subtitle resolves to "Stage Manager" (not the
    // company), while the Overview Company field still shows a value.
    customFieldValues: [
      { id: "val_role", value: "Stage Manager", customField: ROLE_FIELD },
      {
        id: "val_company",
        value: "Mainstage GmbH",
        customField: COMPANY_FIELD,
      },
      { id: "val_diet", value: "vegetarian", customField: DIET_FIELD },
    ],
    relatedAttendees: DESIGN_RELATED,
    assignedItems: DESIGN_ASSIGNED_ITEMS,
    remarks: [COUNTED_REMARKS[0]] as AttendeeDetailRecord["remarks"],
    ...overrides,
  });

const meta = {
  title: "Dashboard/Attendees/AttendeeDetailDrawer",
  component: AttendeeDetailDrawer,
  args: {
    workspaceSlug: "demo",
    eventSlug: "mainstage-fest-2026",
    guestlistSlug: "mainstage-crew",
    attendee: makeAttendee(),
    activeTab: "overview",
    activeFields: ACTIVE_FIELDS,
    guestlists: GUESTLISTS,
    permissions: getAttendeePermissions(ALL_ATTENDEE_PERMISSIONS),
    isArchived: false,
    timezone: "Europe/Berlin",
    eligibleItems: ELIGIBLE_ITEMS,
    eventDates: EVENT_DATES,
    relatedCandidates: RELATED_CANDIDATES,
    activity: EMPTY_ACTIVITY,
    mutations: MUTATIONS,
    assignedItemMutations: ASSIGNED_ITEM_MUTATIONS,
    remarkMutations: REMARK_MUTATIONS,
    relatedMutations: RELATED_MUTATIONS,
    onClose: fn(),
    onChanged: fn(),
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* Bounded-height column so the drawer's flex-1 body scrolls and the
            footer action bar pins, matching the real WorkspaceSide pane. */}
        <div className="flex h-[720px] w-[40rem] min-h-0 flex-col border-border-1 border-l">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
    // Provides the mock router (drawer tab Links) + event/workspace context.
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
} satisfies Meta<typeof AttendeeDetailDrawer>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Read-first PROFILE · QUICK FIELDS grid: the viewer has `attendee.update`, so
 * each value reads as plain detail text and becomes an input only on click
 * (per-field inline edit). There is no save footer — the footer holds only
 * approve/decline.
 */
export const Overview: Story = {};

/** Approved attendee: the action bar reflects the approved state. */
export const Approved: Story = {
  args: {
    attendee: makeAttendee({ status: "APPROVED" }),
  },
};

/** Declined attendee. */
export const Declined: Story = {
  args: {
    attendee: makeAttendee({ status: "DECLINED" }),
  },
};

/**
 * Viewer lacks `attendee.update` (and approve/decline/change/delete): the
 * Overview is a READ-ONLY detail display — values render as static text with no
 * edit affordance and never enter edit mode, and there is no action bar.
 */
export const ViewOnly: Story = {
  args: {
    permissions: getAttendeePermissions([
      "attendee.view",
      "attendee.remarks.view",
      "attendee.related.view",
      "attendee.activity.view",
    ]),
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248",
      permissions: ["attendee.view"],
    },
  },
};

/**
 * Editable grid with optional values left empty: empty fields read their muted
 * "Add" placeholder (clicking enters edit), while the required Company field still
 * shows its `*`. Email is cleared, so it reads its optional placeholder too.
 */
export const MissingOptionalFields: Story = {
  args: {
    attendee: makeAttendee({
      email: null,
      customFieldValues: [
        {
          id: "val_company",
          value: "Mainstage GmbH",
          customField: COMPANY_FIELD,
        },
      ],
    }),
  },
};

/** No email + a guestlist with no custom fields: the Details section is hidden
 *  entirely, so the Overview opens straight into Assigned items / Related. */
export const MinimalAttendee: Story = {
  args: {
    attendee: makeAttendee({ email: null, customFieldValues: [] }),
    activeFields: [],
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("heading", { name: "Details" })).toBeNull();
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
  },
};

/** Overview summarizes assigned items without duplicating the Items tab manager. */
export const OverviewWithAssignedItems: Story = {
  args: {
    attendee: makeAttendee({
      assignedItems: COUNTED_ASSIGNED_ITEMS,
    }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Crew Lanyard").length).toBeGreaterThan(0);
    await expect(
      canvas.getByRole("button", { name: /view all assigned items/i }),
    ).toBeVisible();
  },
};

/** Items tab owns the assign/remove item-management view. */
export const Items: Story = {
  args: {
    activeTab: "items",
    attendee: makeAttendee({
      assignedItems: COUNTED_ASSIGNED_ITEMS,
    }),
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248/items",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Crew Lanyard").length).toBeGreaterThan(0);
    await expect(canvas.getByRole("button", { name: "Assign" })).toBeVisible();
  },
};

/**
 * Full-shell design reference for the Items tab (docs/designs/attendees/items
 * `items-tab.png`): Lina Brandt · Mainstage Crew · Stage Manager · AT-1248, the
 * 6-group design item set with one pending review, and the decision bar reading
 * "1 item pending review · Submitted Jun 14". The rich issued/download item
 * states are mock-only and shown 1:1 in the standalone AssignedItems/ItemsTab
 * + Inspect stories; the production data path here renders approved-only.
 */
export const ItemsDesign: Story = {
  args: {
    activeTab: "items",
    attendee: makeDesignAttendee(),
    activity: { ...EMPTY_ACTIVITY, totalCount: 6 },
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/AT-1248/items",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("VIP Wristband").length).toBeGreaterThan(
      0,
    );
    // The pending item drives the decision bar's approve/decline affordances.
    await expect(
      canvas.getByRole("button", { name: /approve attendee/i }),
    ).toBeInTheDocument();
  },
};

/**
 * Approving a pending attendee that holds the item-approve permission cascades:
 * one click approves the attendee AND its still-pending assigned items.
 */
export const ApproveCascadesToItems: Story = {
  args: {
    attendee: makeDesignAttendee(),
    permissions: getAttendeePermissions([
      ...ALL_ATTENDEE_PERMISSIONS,
      "item.approve",
    ]),
    mutations: {
      ...MUTATIONS,
      approveAttendee: fn(() => Promise.resolve({})),
    } as unknown as AttendeeDetailDrawerProps["mutations"],
    assignedItemMutations: {
      ...ASSIGNED_ITEM_MUTATIONS,
      approveAssignedItems: fn(() => Promise.resolve({})),
    } as unknown as AttendeeDetailDrawerProps["assignedItemMutations"],
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /approve attendee/i }),
    );
    await expect(args.mutations.approveAttendee).toHaveBeenCalled();
    await expect(
      args.assignedItemMutations.approveAssignedItems,
    ).toHaveBeenCalled();
  },
};

/**
 * Full-shell design reference for the Overview tab (`overview-tab.png`): the
 * assigned-items preview block (capped at 5, "6 assigned items · 9 total
 * assigned · 1 pending review"), related attendee Marcus B., and recent
 * activity, inside the polished header + decision-bar shell.
 */
export const OverviewDesign: Story = {
  args: {
    attendee: makeDesignAttendee(),
    activity: { ...EMPTY_ACTIVITY, rows: SAMPLE_ACTIVITY_ROWS, totalCount: 6 },
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/AT-1248",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
};

/** Tab count badges for Notes / Activity only (design `DetailTabs`). */
export const WithCountBadges: Story = {
  args: {
    attendee: makeAttendee({
      assignedItems: COUNTED_ASSIGNED_ITEMS,
      remarks: COUNTED_REMARKS,
    }),
    activity: {
      ...EMPTY_ACTIVITY,
      totalCount: 6,
    },
  },
};

/** Notes tab: compact composer and internal notes styled like operational rows. */
export const Remarks: Story = {
  args: {
    activeTab: "remarks",
    attendee: makeAttendee({
      remarks: COUNTED_REMARKS,
    }),
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248/remarks",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
};

/** Notes tab empty state mirrors the NoNotes design panel. */
export const RemarksEmpty: Story = {
  args: {
    activeTab: "remarks",
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248/remarks",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
};

/** Activity tab: dense timeline inside the same drawer section rhythm. */
export const Activity: Story = {
  args: {
    activeTab: "activity",
    activity: {
      ...EMPTY_ACTIVITY,
      rows: SAMPLE_ACTIVITY_ROWS,
      totalCount: SAMPLE_ACTIVITY_ROWS.length,
      hasNextPage: true,
    },
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248/activity",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
};

/** Activity tab empty state mirrors the NoActivity design panel. */
export const ActivityEmpty: Story = {
  args: {
    activeTab: "activity",
  },
  parameters: {
    app: {
      route:
        "/demo/events/mainstage-fest-2026/attendees/mainstage-crew/CRW-1248/activity",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
  },
};

/**
 * Archived event ⇒ read-only: the viewer keeps every attendee permission, but
 * `isArchived` hides/disables all mutating affordances — no inline edit, no
 * approve/decline, no delete menu, no assign/notes/related controls (spec 0029
 * §State Transitions; the backend `assertEventEditable` rule stays authoritative).
 * The action bar shows the read-only note instead of buttons.
 */
export const Archived: Story = {
  args: {
    isArchived: true,
  },
};

/**
 * Narrow viewport (320px): the drawer becomes the full-width mobile detail pane
 * (design `mobile-detail.html`). The header shows the mobile back affordance, the
 * tab strip stays scannable, and the action bar pins. No overlap with the shell.
 */
export const MobileNarrow: Story = {
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* Mobile detail fills the viewport width (no fixed pane width). */}
        <div className="flex h-[720px] min-h-0 flex-col">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    viewport: { defaultViewport: "mobileSm" },
  },
};
