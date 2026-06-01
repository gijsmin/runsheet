import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import { ActivityRow } from "@/modules/workspaces/activity/components/activity-row";
import type {
  ActivityFormatContext,
  ActivityRowForDisplay,
} from "@/modules/workspaces/activity/lib/activity-feed";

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
