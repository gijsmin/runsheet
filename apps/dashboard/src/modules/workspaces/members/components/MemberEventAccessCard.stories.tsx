import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { DrawerRoleOption } from "@/components/drawer/member-drawer-role-card";
import { MemberEventAccessCard } from "@/modules/workspaces/members/components/member-event-access-card";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockWorkspace,
  createMockWorkspaceMember,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.members.view",
    "workspace.members.update",
    "event.members.manage",
  ],
});

const eventRoles: DrawerRoleOption[] = [
  {
    id: "role_event_manager",
    name: "Event manager",
    description: "Can manage assigned events.",
    key: "event_manager",
  },
  {
    id: "role_check_in",
    name: "Check-in",
    description: "Can check in attendees.",
    key: "check_in",
  },
];

const memberAllEvents = createMockWorkspaceMember({
  id: "membership_admin",
  firstName: "Alex",
  lastName: "Riley",
  email: "alex.riley@example.com",
  roleId: "role_admin",
  roleName: "Admin",
  roleKey: "admin",
  allEvents: true,
  specificEventCount: 0,
});

const memberSpecificEvents = createMockWorkspaceMember({
  id: "membership_event_manager",
  firstName: "Jordan",
  lastName: "Park",
  email: "jordan.park@example.com",
  roleId: "role_event_manager",
  roleName: "Event manager",
  roleKey: "event_manager",
  allEvents: false,
  specificEventCount: 1,
  eventMemberships: [
    {
      id: "evm_spring_gala",
      event: {
        id: "evt_spring_gala",
        name: "Spring Gala 2026",
        slug: "spring-gala",
        dates: [{ startsAt: "2026-06-13T17:00:00.000Z" }],
        permissions: ["event.members.manage"],
      },
      role: {
        id: "role_event_manager",
        name: "Event manager",
        key: "event_manager",
      },
    },
  ],
});

const memberNoAccess = createMockWorkspaceMember({
  id: "membership_check_in",
  firstName: "Sam",
  lastName: "Liu",
  email: "sam.liu@example.com",
  roleId: "role_check_in",
  roleName: "Check-in",
  roleKey: "check_in",
  allEvents: false,
  specificEventCount: 0,
});

const meta = {
  title: "Dashboard/Members/MemberEventAccessCard",
  component: MemberEventAccessCard,
  args: {
    workspace: ownerWorkspace,
    member: memberAllEvents,
    eventRoles,
    onSuccess: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-1 bg-surface px-5 py-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {
      route: STORYBOOK_ROUTE,
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof MemberEventAccessCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllEventsViaWorkspaceRole: Story = {};

export const SpecificEventAccess: Story = {
  args: {
    member: memberSpecificEvents,
  },
};

export const NoEventAccess: Story = {
  args: {
    member: memberNoAccess,
  },
};
