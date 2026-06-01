import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RoleDetailAssignedUsersTab } from "@/modules/workspaces/roles/components/role-detail-assigned-users-tab";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockRoleDetail,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.roles.view",
    "workspace.members.update",
    "event.members.manage",
  ],
});

const workspaceRole = createMockRoleDetail({
  id: "role_event_creator",
  name: "Event creator",
  scope: "WORKSPACE",
  isSystem: false,
  assignedMemberCount: 0,
});

const eventRole = createMockRoleDetail({
  id: "role_event_manager",
  name: "Event manager",
  scope: "EVENT",
  isSystem: false,
  assignedMemberCount: 0,
});

const meta = {
  title: "Dashboard/Roles/RoleDetailAssignedUsersTab",
  component: RoleDetailAssignedUsersTab,
  args: {
    workspace: ownerWorkspace,
    role: workspaceRole,
    onRoleAssignmentsChanged: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-1 bg-surface">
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
} satisfies Meta<typeof RoleDetailAssignedUsersTab>;

export default meta;

type Story = StoryObj<typeof meta>;

// useRoleAssignedMembers / useRoleAssignedInvitations / useRoleAssigned-
// EventMemberships queries bypass cleanly; the tab renders its empty state.
// Assigned-row rendering is exercised by member-list and event-view stories.

export const WorkspaceScopeEmpty: Story = {};

export const EventScopeEmpty: Story = {
  args: {
    role: eventRole,
  },
};

export const SystemRoleNoAssignButton: Story = {
  args: {
    role: createMockRoleDetail({
      id: "role_admin",
      name: "Admin",
      isSystem: true,
    }),
  },
};
