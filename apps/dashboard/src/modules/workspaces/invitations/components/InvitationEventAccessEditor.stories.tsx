import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import { fn } from "storybook/test";
import { InvitationEventAccessEditor } from "@/modules/workspaces/invitations/components/invitation-event-access-editor";

type EditorProps = ComponentProps<typeof InvitationEventAccessEditor>;
type AccessRow = EditorProps["rows"][number];

const eventManagerRole = {
  id: "role_event_manager",
  name: "Event Manager",
  description: "Manage event settings and access.",
  key: "event_manager",
};

const checkInRole = {
  id: "role_checkin",
  name: "Check-in Staff",
  description: "Run check-in operations.",
  key: "checkin_staff",
};

const eventRoles = [eventManagerRole, checkInRole];

const events = [
  {
    id: "evt_spring_gala",
    name: "Spring Gala",
    dates: [{ startsAt: "2026-06-13T17:00:00.000Z" }],
  },
  {
    id: "evt_summer_showcase",
    name: "Summer Showcase",
    dates: [{ startsAt: "2026-08-10T17:00:00.000Z" }],
  },
];

const rows = [
  {
    event: {
      id: "evt_spring_gala",
      name: "Spring Gala",
      status: "ACTIVE",
      archivedAt: null,
      deletedAt: null,
      dates: [{ startsAt: "2026-06-13T17:00:00.000Z" }],
    },
    role: eventManagerRole,
  },
  {
    event: {
      id: "evt_summer_showcase",
      name: "Summer Showcase",
      status: "ACTIVE",
      archivedAt: null,
      deletedAt: null,
      dates: [{ startsAt: "2026-08-10T17:00:00.000Z" }],
    },
    role: checkInRole,
  },
] satisfies AccessRow[];

const baseMode = {
  kind: "drawer",
  onAddGrant: fn(),
  onRemoveGrant: fn(),
  onChangeRole: fn(),
} satisfies EditorProps["mode"];

const meta = {
  title: "Dashboard/Invitations/InvitationEventAccessEditor",
  component: InvitationEventAccessEditor,
  args: {
    mode: baseMode,
    rows,
    availableEvents: events,
    eventRoles,
    canManageInvitations: true,
    canManageEvent: () => true,
    busy: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(42rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface pb-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof InvitationEventAccessEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DrawerSpecificEvents: Story = {};

export const AllEventsBranch: Story = {
  args: {
    allEventsBranch: true,
    rows: [],
  },
};

export const EmptyReadOnly: Story = {
  args: {
    rows: [],
    canManageInvitations: false,
  },
};

export const DialogPicker: Story = {
  args: {
    mode: {
      kind: "dialog",
      onAddGrant: fn(),
      onRemoveGrant: fn(),
      onChangeRole: fn(),
    },
    rows: [],
  },
};

export const StaleGrant: Story = {
  args: {
    rows: [
      {
        event: {
          id: "evt_archived",
          name: "Archived Event",
          status: "ARCHIVED",
          archivedAt: "2026-05-01T10:00:00.000Z",
          deletedAt: null,
          dates: [{ startsAt: "2026-05-20T17:00:00.000Z" }],
        },
        role: eventManagerRole,
      },
    ],
  },
};
