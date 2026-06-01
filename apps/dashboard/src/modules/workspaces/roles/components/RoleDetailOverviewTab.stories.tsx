import type { Meta, StoryObj } from "@storybook/react-vite";
import { RoleDetailOverviewTab } from "@/modules/workspaces/roles/components/role-detail-overview-tab";
import {
  createMockRoleDetail,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.roles.view",
    "workspace.roles.update",
    "workspace.roles.restore",
    "workspace.roles.permissions.update",
  ],
});

const customRole = createMockRoleDetail({
  id: "role_event_creator",
  name: "Event creator",
  description: "Can create and manage events.",
  scope: "WORKSPACE",
  isSystem: false,
  assignedMemberCount: 5,
  permissionKeys: ["workspace.view", "event.view"],
});

const meta = {
  title: "Dashboard/Roles/RoleDetailOverviewTab",
  component: RoleDetailOverviewTab,
  args: {
    workspace: ownerWorkspace,
    role: customRole,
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
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof RoleDetailOverviewTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CustomRole: Story = {};

export const SystemRoleReadOnly: Story = {
  args: {
    role: createMockRoleDetail({
      id: "role_admin",
      name: "Admin",
      description: "Can manage workspace settings.",
      isSystem: true,
      assignedMemberCount: 2,
    }),
  },
};

export const DeletedRole: Story = {
  args: {
    role: createMockRoleDetail({
      id: "role_legacy",
      name: "Legacy reviewer",
      description: "Historical role kept for audit trail.",
      isSystem: false,
      isDeleted: true,
      assignedMemberCount: 0,
    }),
  },
};

export const NoEditPermission: Story = {
  args: {
    workspace: createMockWorkspace({
      permissions: ["workspace.view", "workspace.roles.view"],
    }),
  },
};
