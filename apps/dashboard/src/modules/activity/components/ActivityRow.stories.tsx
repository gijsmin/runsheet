import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import type { ActorOption } from "@/modules/activity/components/activity-row";
import { ActivityRow } from "@/modules/activity/components/activity-row";
import type {
  ActivityFormatContext,
  ActivityRowForDisplay,
} from "@/modules/activity/lib/activity-feed";

const actorOptions = [
  {
    id: "usr_morgan",
    label: "Morgan Admin",
    membershipId: "mbr_morgan",
  },
  {
    id: "usr_avery",
    label: "Avery Operations",
    membershipId: "mbr_avery",
  },
  {
    id: "usr_system",
    label: "System automation",
    membershipId: null,
  },
] satisfies ActorOption[];

const actorOptionsById = new Map(
  actorOptions.map((actor) => [actor.id, actor]),
);

const formatContext = {
  actors: actorOptions,
  invitations: [
    {
      id: "invite_cam",
      email: "camera.ops@example.com",
      role: { id: "role_admin", name: "Admin" },
    },
  ],
  members: [
    { id: "mbr_morgan", label: "Morgan Admin" },
    { id: "mbr_avery", label: "Avery Operations" },
  ],
  roles: [
    { id: "role_owner", name: "Owner" },
    { id: "role_admin", name: "Admin" },
    { id: "role_event_manager", name: "Event Manager" },
  ],
} satisfies ActivityFormatContext;

const createActivityRow = (
  overrides: Partial<ActivityRowForDisplay> = {},
): ActivityRowForDisplay => ({
  id: "act_member_invited",
  type: "workspace.member_invited",
  summary: null,
  actorLabel: "Morgan Admin",
  actorType: "user",
  actorUserId: "usr_morgan",
  actorUser: {
    email: "morgan@example.com",
    firstName: "Morgan",
    lastName: "Admin",
  },
  eventId: null,
  event: null,
  targetType: "workspace_invitation",
  targetId: "invite_cam",
  metadata: {
    email: "camera.ops@example.com",
    role_id: "role_admin",
  },
  createdAt: "2026-05-25T10:30:00.000Z",
  ...overrides,
});

const meta = {
  title: "Dashboard/Workspace Activity/ActivityRow",
  component: ActivityRow,
  args: {
    actorOptionsById,
    compactTimestamp: false,
    formatContext,
    row: createActivityRow(),
    workspaceSlug: "demo",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(46rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/activity",
    },
    layout: "centered",
  },
} satisfies Meta<typeof ActivityRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MemberCreatedOrUpdated: Story = {
  args: {
    row: createActivityRow({
      id: "act_member_role_changed",
      type: "workspace.member_role_changed",
      targetType: "workspace_membership",
      targetId: "mbr_avery",
      metadata: {
        role_id: { from: "role_event_manager", to: "role_admin" },
      },
      createdAt: "2026-05-25T09:20:00.000Z",
    }),
  },
};

export const InvitationCreated: Story = {};

export const RolePermissionChanged: Story = {
  args: {
    row: createActivityRow({
      id: "act_role_permissions_changed",
      type: "role.permissions_changed",
      summary: "Event Manager",
      targetType: "role",
      targetId: "role_event_manager",
      metadata: {
        added: ["event.settings.manage", "guestlist.update"],
        removed: ["workspace.billing.manage"],
      },
      createdAt: "2026-05-25T08:10:00.000Z",
    }),
  },
};

export const EventScopedActivity: Story = {
  args: {
    row: createActivityRow({
      id: "act_event_membership_granted",
      type: "event.membership_granted",
      eventId: "evt_spring_gala",
      event: {
        id: "evt_spring_gala",
        slug: "spring-gala",
        name: "Spring Gala",
      },
      targetType: "event_membership",
      targetId: "mbr_avery",
      metadata: {
        workspace_membership_id: "mbr_avery",
        role_id: "role_event_manager",
      },
      createdAt: "2026-05-24T16:45:00.000Z",
    }),
  },
};

export const SystemActor: Story = {
  args: {
    row: createActivityRow({
      id: "act_file_deleted",
      type: "file.deleted",
      summary: "legacy-floor-plan.pdf",
      actorLabel: null,
      actorType: "system",
      actorUser: null,
      actorUserId: null,
      targetType: "file",
      targetId: "file_legacy_floor_plan",
      metadata: {
        size_bytes: 1843200,
      },
      createdAt: "2026-05-23T12:00:00.000Z",
    }),
  },
};

export const LongContent: Story = {
  args: {
    row: createActivityRow({
      id: "act_long_workspace_update",
      type: "workspace.updated",
      summary:
        "International Hospitality Partner Access Workspace With Extended Operational Notes",
      metadata: {
        name: {
          from: "Partner Access",
          to: "International Hospitality Partner Access Workspace",
        },
        default_timezone: {
          from: "Europe/Amsterdam",
          to: "America/Los_Angeles",
        },
        description: {
          from: "Short internal note",
          to: "A much longer operational description used by onsite teams",
        },
      },
      createdAt: "2026-05-22T18:35:00.000Z",
    }),
  },
};

const assignedItemRow = (
  overrides: Partial<ActivityRowForDisplay>,
): ActivityRowForDisplay =>
  createActivityRow({
    actorLabel: "Jules Rivera",
    actorUserId: "usr_morgan",
    actorUser: {
      email: "jules@example.com",
      firstName: "Jules",
      lastName: "Rivera",
    },
    targetType: "attendee",
    targetId: "att_jules",
    ...overrides,
  });

// `quantity` is set by the frontend grouping pass; the metadata otherwise mirrors
// the backend snapshot (item_name + event_date_label + group_id + status).
export const AssignedItemAssigned: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_assigned",
      type: "assigned_item.created",
      metadata: {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "approved",
        quantity: 2,
        group_id: "grp_assign",
      },
      createdAt: "2026-06-04T10:00:00.000Z",
    }),
  },
};

export const AssignedItemAdded: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_added",
      type: "assigned_item.created",
      metadata: {
        item_name: "Weekend Ticket",
        event_date_label: "Weekend",
        status: "pending",
        quantity: 1,
        group_id: "grp_added",
      },
      createdAt: "2026-06-04T09:45:00.000Z",
    }),
  },
};

export const AssignedItemApproved: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_approved",
      type: "assigned_item.approved",
      actorLabel: "Mara Klein",
      metadata: {
        item_name: "VIP Wristband",
        event_date_label: "Sun, Jun 21",
        quantity: 1,
        group_id: "grp_approve",
      },
      createdAt: "2026-06-04T09:30:00.000Z",
    }),
  },
};

export const AssignedItemDeclined: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_declined",
      type: "assigned_item.declined",
      metadata: {
        item_name: "VIP credential",
        event_date_label: "Weekend",
        quantity: 1,
        group_id: "grp_decline",
      },
      createdAt: "2026-06-04T09:15:00.000Z",
    }),
  },
};

export const AssignedItemRevoked: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_revoked",
      type: "assigned_item.revoked",
      metadata: {
        item_name: "Meal voucher",
        event_date_label: "Sat, Jun 20",
        quantity: 1,
        group_id: "grp_revoke",
      },
      createdAt: "2026-06-04T09:00:00.000Z",
    }),
  },
};

export const AssignedItemRestored: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_restored",
      type: "assigned_item.restored",
      actorLabel: "Mara Klein",
      metadata: {
        item_name: "Weekend Parking Ticket",
        event_date_label: "Weekend",
        quantity: 1,
        group_id: "grp_restore",
      },
      createdAt: "2026-06-04T08:45:00.000Z",
    }),
  },
};

// Item issuing (0035). `assigned_item.issued` reuses the assigned-item snapshot
// plus `issue_source` (the attendee-detail path always writes `internal`);
// `assigned_item.issue_undone` is a reversible, logged correction.
export const AssignedItemIssued: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_issued",
      type: "assigned_item.issued",
      actorLabel: "Mara Klein",
      metadata: {
        item_name: "VIP Wristband",
        event_date_label: "Sun, Jun 21",
        quantity: 1,
        issue_source: "internal",
        group_id: "grp_issue",
      },
      createdAt: "2026-06-04T11:00:00.000Z",
    }),
  },
};

export const AssignedItemIssueUndone: Story = {
  args: {
    row: assignedItemRow({
      id: "act_assigned_item_issue_undone",
      type: "assigned_item.issue_undone",
      metadata: {
        item_name: "Meal voucher",
        event_date_label: "Sat, Jun 20",
        quantity: 1,
        group_id: "grp_issue_undo",
      },
      createdAt: "2026-06-04T10:45:00.000Z",
    }),
  },
};

// Check-in (0035). The attendee is the subject; metadata carries only the
// check-in id (+ selected event date for `performed`).
export const CheckInPerformed: Story = {
  args: {
    row: assignedItemRow({
      id: "act_checkin_performed",
      type: "checkin.performed",
      summary: "CRW-42 · Lina Brandt",
      metadata: { check_in_id: "chk_lina", event_date_id: "ed_sat" },
      createdAt: "2026-06-04T12:00:00.000Z",
    }),
  },
};

export const CheckInUndone: Story = {
  args: {
    row: assignedItemRow({
      id: "act_checkin_undone",
      type: "checkin.undone",
      summary: "CRW-42 · Lina Brandt",
      metadata: { check_in_id: "chk_lina" },
      createdAt: "2026-06-04T11:50:00.000Z",
    }),
  },
};

// Attendee custom-field audit rows. Metadata mirrors the backend `audit` object;
// display values are present only for the `field_and_values` policy and are
// stripped server-side (`values_redacted`) for viewers without field access.
const customFieldRow = (
  audit: Record<string, unknown>,
  overrides: Partial<ActivityRowForDisplay> = {},
): ActivityRowForDisplay =>
  assignedItemRow({
    id: "act_custom_field_updated",
    type: "attendee.custom_field_value_updated",
    eventId: "evt_spring_gala",
    event: { id: "evt_spring_gala", slug: "spring-gala", name: "Spring Gala" },
    metadata: { audit },
    createdAt: "2026-06-04T10:15:00.000Z",
    ...overrides,
  });

export const CustomFieldValueChanged: Story = {
  args: {
    row: customFieldRow({
      field_id: "cf_diet",
      field_label: "Dietary requirements",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      old_display_value: "Vegetarian",
      new_display_value: "Vegan",
    }),
  },
};

// Inside an attendee's (event-scoped) Activity tab the per-row event chip is
// suppressed, since the whole feed already belongs to one event.
export const CustomFieldValueChangedEventScoped: Story = {
  args: {
    hideEventBadge: true,
    row: customFieldRow({
      field_id: "cf_diet",
      field_label: "Dietary requirements",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      old_display_value: "Vegetarian",
      new_display_value: "Vegan",
    }),
  },
};

// In the workspace/member feed the row also shows WHICH attendee it is about
// (attendee chip) alongside the event chip.
export const CustomFieldValueChangedWorkspaceFeed: Story = {
  args: {
    row: customFieldRow(
      {
        field_id: "cf_company",
        field_label: "Company",
        field_type: "text",
        audit_visibility: "field_and_values",
        change_kind: "changed",
        old_display_value: "Arie BV",
        new_display_value: "Arie's BV",
      },
      {
        targetType: "attendee",
        targetId: "att_yuki",
        targetAttendee: {
          id: "att_yuki",
          name: "Yuki Aelbrecht",
          displayId: "CRW-8",
        },
      },
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The `default` density keeps the attendee + event context chips (links).
    await expect(
      canvas.getByRole("link", { name: "Yuki Aelbrecht" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: "Spring Gala" }),
    ).toBeVisible();
  },
};

// A row that carries event + attendee context, used to prove the `scoped` and
// `compact` densities suppress those chips (the feed is already scoped).
const scopedItemRow = (): ActivityRowForDisplay =>
  assignedItemRow({
    id: "act_scoped_parking",
    type: "assigned_item.approved",
    actorLabel: "Admin User",
    actorUserId: null,
    actorUser: null,
    eventId: "evt_spring_gala",
    event: { id: "evt_spring_gala", slug: "spring-gala", name: "Spring Gala" },
    targetAttendee: {
      id: "att_jules",
      name: "Jules Rivera",
      displayId: "GST-91",
    },
    metadata: {
      item_name: "Parking Pass",
      event_date_label: "Show Day 2",
      quantity: 1,
      group_id: "grp_scoped",
    },
    createdAt: "2026-06-04T11:13:00.000Z",
  });

// Attendee History tab density: smaller chrome, actor + parsed label, but the
// redundant attendee/event chips are hidden by the density default.
export const Scoped: Story = {
  args: {
    density: "scoped",
    row: scopedItemRow(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Parking Pass · Show Day 2")).toBeVisible();
    await expect(canvas.getByText("Admin User")).toBeVisible();
    // The scoped density hides the redundant attendee + event chips (links).
    expect(canvas.queryByRole("link", { name: "Jules Rivera" })).toBeNull();
    expect(canvas.queryByRole("link", { name: "Spring Gala" })).toBeNull();
  },
};

// Overview "Latest history" card density: card-sized row, primary label + an
// actor-only second line, subtle inline time, no chips.
export const Compact: Story = {
  args: {
    compactTimestamp: true,
    density: "compact",
    row: scopedItemRow(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Parking Pass · Show Day 2")).toBeVisible();
    // Actor renders on its own secondary line.
    await expect(canvas.getByText("Admin User")).toBeVisible();
    // No large context chips (the time is rendered but locale/TZ-dependent, so
    // it is verified visually rather than asserted here).
    expect(canvas.queryByRole("link", { name: "Jules Rivera" })).toBeNull();
    expect(canvas.queryByRole("link", { name: "Spring Gala" })).toBeNull();
  },
};

export const CustomFieldValueSet: Story = {
  args: {
    row: customFieldRow({
      field_id: "cf_shirt",
      field_label: "T-shirt size",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "added",
      old_display_value: null,
      new_display_value: "Large",
    }),
  },
};

export const CustomFieldValueCleared: Story = {
  args: {
    row: customFieldRow({
      field_id: "cf_shirt",
      field_label: "T-shirt size",
      field_type: "select",
      audit_visibility: "field_and_values",
      change_kind: "cleared",
      old_display_value: "Large",
      new_display_value: null,
    }),
  },
};

export const CustomFieldMultiSelectChanged: Story = {
  args: {
    row: customFieldRow({
      field_id: "cf_access",
      field_label: "Access zones",
      field_type: "multi_select",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      old_display_value: "VIP, Backstage",
      new_display_value: "VIP, Backstage, Catering",
    }),
  },
};

export const CustomFieldValueRedacted: Story = {
  args: {
    row: customFieldRow({
      field_id: "cf_medical",
      field_label: "Medical notes",
      field_type: "long_text",
      audit_visibility: "field_and_values",
      change_kind: "changed",
      values_redacted: true,
    }),
  },
};

export const AttendeeNameAndEmailUpdated: Story = {
  args: {
    row: assignedItemRow({
      id: "act_attendee_updated",
      type: "attendee.updated",
      metadata: {
        name: {
          old_display_value: "Sebastián Carvalho",
          new_display_value: "Sebastián C. Carvalho",
        },
        email: {
          old_display_value: "old@example.com",
          new_display_value: "new@example.com",
        },
      },
      createdAt: "2026-06-04T10:20:00.000Z",
    }),
  },
};
