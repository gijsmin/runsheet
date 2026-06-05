import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { AppError } from "@/lib/app-error";
import type { useAssignedItemMutations } from "@/modules/attendees/api/use-assigned-item-mutations";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import type { useRelatedAttendeeMutations } from "@/modules/attendees/api/use-related-attendee-mutations";
import { AttendeeOverviewTab } from "@/modules/attendees/components/attendee-overview-tab";
import { getAttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/**
 * Read-first Overview detail panel (CONFIRMED PRODUCT DECISION — the DETAILS grid
 * holds ONLY custom fields; name/email/guestlist moved to the header). These
 * stories drive each inline-editing state in isolation and without live data so
 * the surface can be MCP-validated state by state: read at rest, a field in active
 * edit, a pending save, an inline validation error, permission/archived read-only,
 * the custom select + text fields, and the related-attendees section. The drawer
 * header/footer (identity edit + status pill + approve/decline) live in
 * `AttendeeDetailDrawer`; this surface is the DETAILS grid + assigned-items +
 * related sections only.
 */

const NOW = "2026-05-20T10:00:00.000Z";

const ALL_PERMISSIONS = [
  "attendee.view",
  "attendee.update",
  "attendee.delete",
  "attendee.approve",
  "attendee.decline",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
  "item.assign",
];

const VIEW_ONLY_PERMISSIONS = ["attendee.view", "attendee.related.view"];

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

/** A text custom field at a given sort order (for the show-all overflow fixture). */
const makeTextField = (
  id: string,
  label: string,
  sortOrder: number,
): CustomFieldRecord => ({
  id,
  label,
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: NOW,
  updatedAt: NOW,
});

/** 9 ACTIVE custom fields — exceeds the 6-field visible limit, so the show-all toggle renders. */
const MANY_FIELDS: CustomFieldRecord[] = [
  COMPANY_FIELD,
  ROLE_FIELD,
  DIET_FIELD,
  makeTextField("field_phone", "Phone", 3),
  makeTextField("field_plate", "License plate", 4),
  makeTextField("field_shirt", "Shirt size", 5),
  makeTextField("field_emergency", "Emergency contact", 6),
  makeTextField("field_arrival", "Arrival note", 7),
  makeTextField("field_badge", "Badge name", 8),
];

const relatedGuestlist = {
  id: "gl_crew",
  name: "Mainstage Crew",
  slug: "mainstage-crew",
  color: "#5E6AD2",
  codePrefix: "CRW",
};

const RELATED: AttendeeDetailRecord["relatedAttendees"] = [
  {
    id: "rel_1",
    // Stored as the stable relation key; the UI renders its translated label.
    relationType: "manager",
    attendee: {
      id: "att_2",
      name: "Marko Vidic",
      displayId: "CRW-1310",
      displayNumber: 1310,
      email: "marko@mainstage.co",
      status: "APPROVED",
      createdAt: NOW,
      guestlist: relatedGuestlist,
    },
  },
  {
    id: "rel_2",
    relationType: null,
    attendee: {
      id: "att_3",
      name: "Priya Nair",
      displayId: "PRS-204",
      displayNumber: 204,
      email: "priya@press.example",
      status: "PENDING",
      createdAt: NOW,
      guestlist: {
        ...relatedGuestlist,
        id: "gl_press",
        name: "Press",
        slug: "press",
      },
    },
  },
];

const ASSIGNED_ITEMS: AttendeeDetailRecord["assignedItems"] = [
  {
    id: "assigned_lanyard_1",
    status: "APPROVED",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: null,
    item: {
      id: "item_lanyard",
      name: "VIP credential",
      description: null,
      category: "ACCESS",
      color: "#5E6AD2",
      icon: "badge",
      status: "ACTIVE",
    },
    eventDate: null,
  },
  {
    id: "assigned_lanyard_2",
    status: "APPROVED",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: null,
    item: {
      id: "item_lanyard",
      name: "VIP credential",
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
    status: "PENDING",
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: { id: "user_jules", firstName: "Jules", lastName: "Renard" },
    item: {
      id: "item_meal",
      name: "Meal voucher",
      description: null,
      category: "VOUCHER",
      color: "#15824B",
      icon: "ticket",
      status: "ACTIVE",
    },
    eventDate: {
      id: "date_1",
      name: "Friday arrival",
      startsAt: "2026-05-22T16:00:00.000Z",
      endsAt: "2026-05-22T23:00:00.000Z",
      isShowDay: true,
    },
  },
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
    { id: "val_company", value: "Mainstage GmbH", customField: COMPANY_FIELD },
    { id: "val_role", value: "Stage Manager", customField: ROLE_FIELD },
    { id: "val_diet", value: "vegetarian", customField: DIET_FIELD },
  ],
  remarks: [],
  relatedAttendees: RELATED,
  assignedItems: [],
  ...overrides,
});

const okMutation = () => Promise.resolve({});

/** A mutation that never resolves within a story — pins the per-field pending state. */
const pendingMutation = () => new Promise(() => {});

/** A mutation that rejects with an AppError so the inline error + toast path runs. */
const failingMutation = () =>
  Promise.reject(new AppError({ code: "UNKNOWN", message: "boom" }));

/** Spy used by the no-op story to assert an unchanged commit never persists. */
const updateSpy = fn(() => Promise.resolve({}));

const makeMutations = (
  overrides: Partial<Record<string, () => Promise<unknown>>> = {},
) =>
  ({
    createAttendee: okMutation,
    updateAttendee: okMutation,
    approveAttendee: okMutation,
    declineAttendee: okMutation,
    changeAttendeeGuestlist: okMutation,
    deleteAttendee: okMutation,
    restoreAttendee: okMutation,
    setAttendeeCustomFieldValues: okMutation,
    ...overrides,
  }) as unknown as ReturnType<typeof useAttendeeMutations>;

const RELATED_MUTATIONS = {
  addRelatedAttendee: okMutation,
  removeRelatedAttendee: okMutation,
} as unknown as ReturnType<typeof useRelatedAttendeeMutations>;

const ASSIGNED_ITEM_MUTATIONS = {
  assignItem: okMutation,
  removeAssignedItem: okMutation,
} as unknown as ReturnType<typeof useAssignedItemMutations>;

const ELIGIBLE_ITEMS = [
  {
    id: "item_lanyard",
    name: "VIP credential",
    supportsDates: false,
    dates: [],
  },
  { id: "item_meal", name: "Meal voucher", supportsDates: false, dates: [] },
];

const EVENT_DATES = [
  { id: "date_1", label: "Friday arrival" },
  { id: "date_2", label: "Saturday show day" },
];

const baseArgs = {
  workspaceSlug: "demo",
  eventSlug: "mainstage-fest-2026",
  attendee: makeAttendee(),
  activeFields: ACTIVE_FIELDS,
  relatedCandidates: [
    { id: "att_4", name: "Sven Olsen", displayId: "CRW-1402" },
  ],
  eligibleItems: ELIGIBLE_ITEMS,
  eventDates: EVENT_DATES,
  timezone: "Europe/Berlin",
  permissions: getAttendeePermissions(ALL_PERMISSIONS),
  isArchived: false,
  mutations: makeMutations(),
  assignedItemMutations: ASSIGNED_ITEM_MUTATIONS,
  relatedMutations: RELATED_MUTATIONS,
  onChanged: fn(),
};

const meta = {
  title: "Dashboard/Attendees/AttendeeOverviewTab",
  component: AttendeeOverviewTab,
  args: baseArgs,
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* Bounded scroll column mirroring the real WorkspaceSide pane body. */}
        <div className="flex h-[640px] w-[34rem] min-h-0 flex-col border-border-1 border-l bg-canvas">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
    // Provides the sonner Toaster (inline-save failures raise toast.error) plus
    // event/workspace context the surface reads indirectly.
    app: {
      route: "/demo/events/mainstage-fest-2026/attendees/att_1",
      permissions: ALL_PERMISSIONS,
    },
  },
} satisfies Meta<typeof AttendeeOverviewTab>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * (a) Read mode: every custom-field value renders as plain detail text (the
 * Company/Role/Dietary fields), NOT inputs. No save footer.
 */
export const ReadMode: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Values read as edit-trigger buttons, not textboxes, at rest.
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.getByRole("button", { name: /edit role/i }),
    ).toBeInTheDocument();
  },
};

/**
 * (b) A field in active edit: clicking the Role value swaps that one field to a
 * focused input seeded with the stored value; all other fields stay read.
 */
export const FieldEditing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /edit role/i }));
    const input = await canvas.findByRole("textbox", { name: /^role$/i });
    await expect(input).toHaveValue("Stage Manager");
    await expect(input).toHaveFocus();
    // Only the activated field became an input.
    await expect(canvas.getAllByRole("textbox")).toHaveLength(1);
  },
};

/**
 * (c) Saving / pending: a committed change whose mutation is in flight shows the
 * subtle per-field spinner (no global save bar), and the field input is disabled.
 */
export const SavingField: Story = {
  args: {
    mutations: makeMutations({ setAttendeeCustomFieldValues: pendingMutation }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /edit role/i }));
    const input = await canvas.findByRole("textbox", { name: /^role$/i });
    await userEvent.clear(input);
    await userEvent.type(input, "Lead Stage Manager{Enter}");
    await waitFor(() =>
      expect(canvas.getByText(/saving/i)).toBeInTheDocument(),
    );
  },
};

/**
 * (d) Validation error: clearing the required Company field and committing keeps
 * the field in edit with an inline `role=alert` error; the mutation never fires.
 */
export const ValidationError: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /edit company/i }),
    );
    const input = await canvas.findByRole("textbox", { name: /^company$/i });
    await userEvent.clear(input);
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(canvas.getByRole("alert")).toBeInTheDocument());
    await expect(args.onChanged).not.toHaveBeenCalled();
    // Stays in edit (input still present).
    await expect(input).toBeInTheDocument();
  },
};

/**
 * (e) Permission read-only: viewer lacks `attendee.update` — every value renders
 * as static text with no edit affordance and cannot enter edit mode.
 */
export const PermissionReadOnly: Story = {
  args: {
    permissions: getAttendeePermissions(VIEW_ONLY_PERMISSIONS),
  },
  parameters: {
    app: {
      route: "/demo/events/mainstage-fest-2026/attendees/att_1",
      permissions: VIEW_ONLY_PERMISSIONS,
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: /edit role/i }),
    ).toBeNull();
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(canvas.getByText("Stage Manager")).toBeInTheDocument();
  },
};

/**
 * (f) Archived read-only: the viewer keeps `attendee.update` but the event is
 * archived, so the surface is read-only all the same (backend stays authoritative).
 */
export const ArchivedReadOnly: Story = {
  args: {
    isArchived: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: /edit role/i }),
    ).toBeNull();
    await expect(canvas.queryByRole("textbox")).toBeNull();
  },
};

/**
 * (g) Custom fields: opening the Dietary SELECT shows its options inline, and the
 * optional Role TEXT field reads its muted "Add" placeholder when empty.
 */
export const CustomFields: Story = {
  args: {
    attendee: makeAttendee({
      customFieldValues: [
        {
          id: "val_company",
          value: "Mainstage GmbH",
          customField: COMPANY_FIELD,
        },
        { id: "val_diet", value: "vegan", customField: DIET_FIELD },
      ],
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The empty optional Role field reads its placeholder, not an input.
    await expect(
      canvas.getByRole("button", { name: /edit role/i }),
    ).toBeInTheDocument();
    // Opening the select surfaces its options inline.
    await userEvent.click(
      canvas.getByRole("button", { name: /edit dietary/i }),
    );
    await waitFor(() =>
      expect(
        canvas.getByRole("combobox", { name: /dietary/i }),
      ).toBeInTheDocument(),
    );
  },
};

/**
 * (h) Related attendees: the section lists same-event links (name + display ID +
 * optional relation) with an add affordance; this lives inside Overview, not a tab.
 */
export const RelatedAttendees: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Marko Vidic")).toBeInTheDocument();
    await expect(
      canvas.getByText("Manager · Mainstage Crew · CRW-1310"),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", {
        name: /remove link to marko vidic/i,
      }),
    ).toBeInTheDocument();
  },
};

/** Related-attendees empty state: helper text only, with the add affordance. */
export const RelatedAttendeesEmpty: Story = {
  args: {
    attendee: makeAttendee({ relatedAttendees: [] }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Related attendees")).toBeInTheDocument();
    await expect(canvas.getByText("No related attendees")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /add related/i }),
    ).toBeInTheDocument();
  },
};

/**
 * Overview summarizes assigned items by item/date/status. The full assign/remove
 * manager lives in the Items tab, linked from this section.
 */
export const AssignedItems: Story = {
  args: {
    attendee: makeAttendee({ assignedItems: ASSIGNED_ITEMS }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Assigned items" }),
    ).toBeInTheDocument();
    await expect(canvas.getByText("VIP credential")).toBeInTheDocument();
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    await expect(canvas.getByText("Friday arrival")).toBeInTheDocument();
    await expect(canvas.getAllByText("Pending review").length).toBeGreaterThan(
      0,
    );
    await expect(
      canvas.getByRole("button", { name: /view all assigned items/i }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /assign item/i }),
    ).toBeInTheDocument();
  },
};

/** Assigned-item section in read-only mode: status display remains, actions hide. */
export const AssignedItemsReadOnly: Story = {
  args: {
    attendee: makeAttendee({ assignedItems: ASSIGNED_ITEMS }),
    permissions: getAttendeePermissions([
      "attendee.view",
      "attendee.related.view",
      "item.view",
    ]),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("VIP credential")).toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: /assign item/i }),
    ).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: /remove vip credential/i }),
    ).toBeNull();
  },
};

/**
 * Failed save: the mutation rejects, the field stays in edit with the mapped
 * inline error, and a toast is raised. Complements the pending state (c).
 */
export const SaveError: Story = {
  args: {
    mutations: makeMutations({ setAttendeeCustomFieldValues: failingMutation }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /edit role/i }));
    const input = await canvas.findByRole("textbox", { name: /^role$/i });
    await userEvent.clear(input);
    await userEvent.type(input, "Lead Stage Manager{Enter}");
    // Stays in edit with an inline alert after the rejection settles.
    await waitFor(() => expect(canvas.getByRole("alert")).toBeInTheDocument());
  },
};

/**
 * Unchanged commit skips the mutation: opening the Company field and blurring
 * without changing the stored value returns to read WITHOUT calling
 * `setAttendeeCustomFieldValues` (the `getInlineCommit` no-op via the
 * field-value equality).
 */
export const UnchangedFieldNoop: Story = {
  args: {
    attendee: makeAttendee({
      customFieldValues: [
        {
          id: "val_company",
          value: "Mainstage GmbH",
          customField: COMPANY_FIELD,
        },
      ],
    }),
    mutations: makeMutations({ setAttendeeCustomFieldValues: updateSpy }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /edit company/i }),
    );
    const input = await canvas.findByRole("textbox", { name: /^company$/i });
    // Blur without changing the stored value.
    input.blur();
    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: /edit company/i }),
      ).toBeInTheDocument(),
    );
    await expect(updateSpy).not.toHaveBeenCalled();
  },
};

/**
 * QuickFields hover/edit affordance: each editable value reveals a pencil on
 * hover/focus and enters edit on click (the row reads as plain text at rest).
 * Drives the one-field-per-row layout's hover hint without asserting CSS.
 */
export const QuickFieldsHoverEdit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const roleTrigger = canvas.getByRole("button", { name: /edit role/i });
    // Hover reveals the affordance; clicking enters inline edit for that row only.
    await userEvent.hover(roleTrigger);
    await userEvent.click(roleTrigger);
    const input = await canvas.findByRole("textbox", { name: /^role$/i });
    await expect(input).toHaveFocus();
    await expect(canvas.getAllByRole("textbox")).toHaveLength(1);
  },
};

/**
 * Show-all toggle (collapsed): with more than six custom fields the overflow is
 * hidden behind "Show all fields" and the later fields are not yet rendered.
 */
export const ShowAllFieldsCollapsed: Story = {
  args: {
    attendee: makeAttendee({
      customFieldValues: [
        {
          id: "val_company",
          value: "Mainstage GmbH",
          customField: COMPANY_FIELD,
        },
      ],
    }),
    activeFields: MANY_FIELDS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: /show all fields/i }),
    ).toHaveAttribute("aria-expanded", "false");
    // A field past the 6-field limit is not rendered while collapsed.
    await expect(canvas.queryByText("Badge name")).toBeNull();
  },
};

/**
 * Show-all toggle (expanded): clicking "Show all fields" reveals the overflow
 * fields and flips the toggle to "Show fewer"; clicking again collapses.
 */
export const ShowAllFieldsExpanded: Story = {
  args: {
    attendee: makeAttendee({
      customFieldValues: [
        {
          id: "val_company",
          value: "Mainstage GmbH",
          customField: COMPANY_FIELD,
        },
      ],
    }),
    activeFields: MANY_FIELDS,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /show all fields/i }),
    );
    await waitFor(() =>
      expect(canvas.getByText("Badge name")).toBeInTheDocument(),
    );
    const collapse = canvas.getByRole("button", { name: /show fewer/i });
    await expect(collapse).toHaveAttribute("aria-expanded", "true");
    // Collapsing hides the overflow field again.
    await userEvent.click(collapse);
    await waitFor(() => expect(canvas.queryByText("Badge name")).toBeNull());
  },
};

/**
 * Relation combobox: the "Add related" dialog's relationship field is a
 * searchable combobox over the controlled relation-type key set. Typing the
 * "+1" alias surfaces the translated "Plus-one" label; selecting it stores the
 * stable key (the API never receives a label).
 */
export const RelationCombobox: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /add related/i }));
    // The dialog + combobox listbox portal to the body, so query the screen.
    const relationInput = await screen.findByRole("combobox", {
      name: /relationship/i,
    });
    // The relationship control is a searchable combobox, not a free-text input.
    await userEvent.type(relationInput, "+1");
    // The "+1" alias matches the plus_one key and shows its translated label.
    const option = await screen.findByRole("option", { name: /plus-one/i });
    await userEvent.click(option);
    await expect(relationInput).toHaveValue("Plus-one");
  },
};

const ACTIVITY_PREVIEW_ROWS: AttendeeActivityNode[] = [
  {
    id: "act_added_vip",
    type: "assigned_item.created",
    summary: "Lina Brandt",
    actorLabel: "Jules R.",
    actorType: "USER",
    actorUserId: null,
    actorUser: null,
    eventId: "event_1",
    event: {
      id: "event_1",
      slug: "mainstage-fest-2026",
      name: "Mainstage Fest",
    },
    targetType: "assigned_item",
    targetId: "assigned_vip",
    targetAttendee: null,
    metadata: {
      item_name: "VIP Wristband",
      event_date_label: null,
      status: "approved",
      quantity: 1,
      group_id: "grp_preview",
    },
    createdAt: "2026-05-20T08:00:00.000Z",
  },
  {
    id: "act_approved",
    type: "attendee.approved",
    summary: "Lina Brandt",
    actorLabel: "Jules R.",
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
    createdAt: "2026-05-19T16:30:00.000Z",
  },
];

/**
 * Recent-activity preview at the bottom of Overview (design `screens/detail`
 * RECENT ACTIVITY): the three most recent rows plus a "View all" link.
 */
export const ActivityPreview: Story = {
  args: {
    activityPreview: {
      workspaceSlug: "demo",
      rows: ACTIVITY_PREVIEW_ROWS,
      viewAll: "View all",
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("View all")).toBeInTheDocument();
    // The recent rows reuse the shared ActivityRow formatter; the item snapshot
    // subject ("1× VIP Wristband") is unique to the activity preview row.
    await expect(canvas.getByText(/VIP Wristband/i)).toBeInTheDocument();
  },
};
