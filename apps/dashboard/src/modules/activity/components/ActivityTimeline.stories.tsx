import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import type { ActorOption } from "@/modules/activity/components/activity-row";
import { ActivityTimeline } from "@/modules/activity/components/activity-timeline";
import type {
  ActivityFormatContext,
  ActivityPeriodLabel,
  ActivityRowForDisplay,
} from "@/modules/activity/lib/activity-feed";
import type { ActivityDensity } from "@/modules/activity/lib/activity-model";

type TimelineRow = ActivityRowForDisplay & { id: string };

type ActivityTimelineStoryArgs = {
  actorOptionsById: ReadonlyMap<string, ActorOption>;
  density?: ActivityDensity;
  formatContext: ActivityFormatContext;
  groups: Array<{ label: ActivityPeriodLabel; rows: TimelineRow[] }>;
  workspaceSlug: string;
};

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
      id: "invite_vendor",
      email: "vendor.access@example.com",
      role: { id: "role_event_manager", name: "Event Manager" },
    },
  ],
  members: [
    { id: "mbr_morgan", label: "Morgan Admin" },
    { id: "mbr_avery", label: "Avery Operations" },
  ],
  roles: [
    { id: "role_admin", name: "Admin" },
    { id: "role_event_manager", name: "Event Manager" },
  ],
} satisfies ActivityFormatContext;

const createTimelineRow = (
  overrides: Partial<TimelineRow> = {},
): TimelineRow => ({
  id: "act_workspace_updated",
  type: "workspace.updated",
  summary: "Spring Gala Operations",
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
  targetType: "workspace",
  targetId: "wrk_demo",
  metadata: {
    name: {
      from: "Spring Gala",
      to: "Spring Gala Operations",
    },
  },
  createdAt: "2026-05-25T10:30:00.000Z",
  ...overrides,
});

const timelineGroups = [
  {
    label: "activity.period.today",
    rows: [
      createTimelineRow(),
      createTimelineRow({
        id: "act_invite_vendor",
        type: "workspace.member_invited",
        summary: null,
        targetType: "workspace_invitation",
        targetId: "invite_vendor",
        metadata: {
          email: "vendor.access@example.com",
          role_id: "role_event_manager",
        },
        createdAt: "2026-05-25T08:15:00.000Z",
      }),
    ],
  },
  {
    label: "activity.period.yesterday",
    rows: [
      createTimelineRow({
        id: "act_role_permissions_changed",
        type: "role.permissions_changed",
        summary: "Event Manager",
        targetType: "role",
        targetId: "role_event_manager",
        metadata: {
          added: ["event.settings.manage", "guestlist.update"],
          removed: ["workspace.billing.manage"],
        },
        createdAt: "2026-05-24T15:45:00.000Z",
      }),
    ],
  },
] satisfies Array<{ label: ActivityPeriodLabel; rows: TimelineRow[] }>;

const extendedTimelineGroups = [
  ...timelineGroups,
  {
    label: "activity.period.earlier",
    rows: [
      createTimelineRow({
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
        createdAt: "2026-05-18T12:00:00.000Z",
      }),
      createTimelineRow({
        id: "act_system_file_deleted",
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
        createdAt: "2026-05-16T09:00:00.000Z",
      }),
    ],
  },
] satisfies Array<{ label: ActivityPeriodLabel; rows: TimelineRow[] }>;

const ActivityTimelineStory = (args: ActivityTimelineStoryArgs) => (
  <ActivityTimeline {...args} />
);

const meta = {
  title: "Dashboard/Workspace Activity/ActivityTimeline",
  component: ActivityTimelineStory,
  args: {
    actorOptionsById,
    formatContext,
    groups: timelineGroups,
    workspaceSlug: "demo",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))]">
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
} satisfies Meta<typeof ActivityTimelineStory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GroupedTimeline: Story = {};

export const MultiplePeriods: Story = {
  args: {
    groups: extendedTimelineGroups,
  },
};

// Attendee History tab density: the same grouped feed at the `scoped` density —
// smaller rows, with the redundant per-row event/attendee chips hidden by the
// density default. (Controlled chip-visibility assertions live in
// `ActivityRow.stories` where the fixtures don't collide with row content.)
export const Scoped: Story = {
  args: {
    density: "scoped",
    groups: extendedTimelineGroups,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The scoped feed still renders its rows (actor resolves from each row).
    await expect(canvas.getAllByText("Morgan Admin").length).toBeGreaterThan(0);
  },
};

export const LongContent: Story = {
  args: {
    groups: [
      {
        label: "activity.period.today",
        rows: [
          createTimelineRow({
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
            createdAt: "2026-05-25T11:00:00.000Z",
          }),
        ],
      },
    ],
  },
};

export const SystemAndMemberActors: Story = {
  args: {
    groups: [
      {
        label: "activity.period.today",
        rows: [
          createTimelineRow({
            id: "act_member_role_changed",
            type: "workspace.member_role_changed",
            targetType: "workspace_membership",
            targetId: "mbr_avery",
            metadata: {
              role_id: { from: "role_event_manager", to: "role_admin" },
            },
            createdAt: "2026-05-25T09:20:00.000Z",
          }),
          createTimelineRow({
            id: "act_system_file_deleted",
            type: "file.deleted",
            summary: "temporary-import.csv",
            actorLabel: null,
            actorType: "system",
            actorUser: null,
            actorUserId: null,
            targetType: "file",
            targetId: "file_temp_import",
            metadata: {
              size_bytes: 4096,
            },
            createdAt: "2026-05-25T08:00:00.000Z",
          }),
        ],
      },
    ],
  },
};
