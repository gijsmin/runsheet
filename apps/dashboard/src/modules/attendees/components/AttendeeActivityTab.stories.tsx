import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AttendeeActivityNode } from "@/modules/attendees/api/use-attendee-activity";
import { AttendeeActivityTab } from "@/modules/attendees/components/attendee-activity-tab";
import { groupAssignedItemActivity } from "@/modules/attendees/lib/group-assigned-item-activity";
import type { ActivityRowForDisplay } from "@/modules/workspaces/activity/lib/activity-feed";

type RawRow = ActivityRowForDisplay & { id: string; metadata: unknown };

const actor = (label: string, userId: string) => ({
  actorLabel: label,
  actorType: "user",
  actorUserId: userId,
  actorUser: {
    email: `${label.split(" ")[0]?.toLowerCase()}@example.com`,
    firstName: label.split(" ")[0] ?? label,
    lastName: label.split(" ")[1] ?? "",
  },
});

const rawRow = (over: Partial<RawRow> & { id: string }): RawRow => ({
  type: "assigned_item.created",
  summary: null,
  eventId: null,
  event: null,
  ...actor("Jules Rivera", "usr_jules"),
  targetType: "attendee",
  targetId: "att_jules",
  metadata: {},
  createdAt: "2026-06-04T10:00:00.000Z",
  ...over,
});

// Two per-unit `created` rows from one assign operation (shared group_id) so the
// grouping pass collapses them to a single "added 2×" row, alongside one row for
// each lifecycle verb. Grouped here exactly as the hook does in the app.
const feed = groupAssignedItemActivity([
  rawRow({
    id: "a1",
    metadata: {
      item_name: "Weekend Ticket",
      event_date_label: "Weekend",
      status: "pending",
      group_id: "grp_add",
      item_id: "item_weekend",
      event_date_id: "date_weekend",
    },
    createdAt: "2026-06-04T10:05:00.000Z",
  }),
  rawRow({
    id: "a2",
    metadata: {
      item_name: "Weekend Ticket",
      event_date_label: "Weekend",
      status: "pending",
      group_id: "grp_add",
      item_id: "item_weekend",
      event_date_id: "date_weekend",
    },
    createdAt: "2026-06-04T10:05:00.000Z",
  }),
  rawRow({
    id: "b1",
    type: "assigned_item.approved",
    ...actor("Mara Klein", "usr_mara"),
    metadata: {
      item_name: "VIP Wristband",
      event_date_label: "Sun, Jun 21",
      group_id: "grp_approve",
      item_id: "item_vip",
      event_date_id: "date_sun",
    },
    createdAt: "2026-06-04T09:40:00.000Z",
  }),
  rawRow({
    id: "c1",
    type: "assigned_item.declined",
    metadata: {
      item_name: "VIP credential",
      event_date_label: "Weekend",
      group_id: "grp_decline",
      item_id: "item_cred",
      event_date_id: "date_weekend",
    },
    createdAt: "2026-06-04T09:20:00.000Z",
  }),
  rawRow({
    id: "d1",
    type: "assigned_item.revoked",
    metadata: {
      item_name: "Meal voucher",
      event_date_label: "Sat, Jun 20",
      group_id: "grp_revoke",
      item_id: "item_meal",
      event_date_id: "date_sat",
    },
    createdAt: "2026-06-04T09:00:00.000Z",
  }),
  rawRow({
    id: "e1",
    type: "assigned_item.restored",
    ...actor("Mara Klein", "usr_mara"),
    metadata: {
      item_name: "Weekend Parking Ticket",
      event_date_label: "Weekend",
      group_id: "grp_restore",
      item_id: "item_parking",
      event_date_id: "date_weekend",
    },
    createdAt: "2026-06-04T08:40:00.000Z",
  }),
  rawRow({
    id: "f1",
    type: "assigned_item.removed",
    metadata: {
      item_name: "Drink Tokens",
      event_date_label: null,
      group_id: "grp_remove",
      item_id: "item_drink",
      event_date_id: null,
    },
    createdAt: "2026-06-04T08:20:00.000Z",
  }),
]) as unknown as AttendeeActivityNode[];

const meta = {
  title: "Dashboard/Attendees/AttendeeActivityTab",
  component: AttendeeActivityTab,
  args: {
    workspaceSlug: "demo",
    rows: feed,
    fetching: false,
    loadingMore: false,
    error: null,
    hasNextPage: false,
    onLoadMore: () => {},
    onRetry: () => {},
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: { route: "/demo/attendees" },
    // This surface is built clean, so enforce a11y here (the global baseline is
    // still "todo" while older stories are audited).
    a11y: { test: "error" },
  },
} satisfies Meta<typeof AttendeeActivityTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AssignedItemLifecycle: Story = {};

export const HasMore: Story = {
  args: { hasNextPage: true },
};

export const Empty: Story = {
  args: { rows: [] },
};

export const Loading: Story = {
  args: { rows: [], fetching: true },
};

export const ErrorState: Story = {
  args: { rows: [], error: new Error("Failed to load activity") },
};
