import type { Meta, StoryObj } from "@storybook/react-vite";
import { RoleDetailPermissionsTab } from "@/modules/workspaces/roles/components/role-detail-permissions-tab";
import { createMockRoleDetail } from "@/storybook/mocks/factories";

const permissions = [
  {
    key: "workspace.view",
    label: "View workspace",
    description: "Read workspace settings.",
    category: "workspace",
  },
  {
    key: "workspace.update",
    label: "Update workspace",
    description: "Modify workspace settings.",
    category: "workspace",
  },
  {
    key: "workspace.members.view",
    label: "View members",
    description: "See the workspace member list.",
    category: "members",
  },
  {
    key: "workspace.members.invite",
    label: "Invite members",
    description: "Send invitations to new members.",
    category: "members",
  },
  {
    key: "workspace.members.update",
    label: "Update members",
    description: "Change member roles.",
    category: "members",
  },
  {
    key: "workspace.roles.view",
    label: "View roles",
    description: "See custom roles.",
    category: "roles",
  },
  {
    key: "workspace.roles.create",
    label: "Create roles",
    description: "Define new custom roles.",
    category: "roles",
  },
  {
    key: "event.view",
    label: "View events",
    description: "See events in this workspace.",
    category: "events",
  },
  {
    key: "event.update",
    label: "Update events",
    description: "Modify event settings.",
    category: "events",
  },
  {
    key: "activity.view",
    label: "View activity",
    description: "Read the workspace activity log.",
    category: "activity",
  },
];

const role = createMockRoleDetail({
  id: "role_event_creator",
  name: "Event creator",
  description: "Can create and manage events.",
  scope: "WORKSPACE",
  isSystem: false,
  permissionKeys: ["workspace.view", "event.view", "event.update"],
});

const meta = {
  title: "Dashboard/Roles/RoleDetailPermissionsTab",
  component: RoleDetailPermissionsTab,
  args: {
    workspaceSlug: "demo",
    role,
    permissions,
    canEdit: true,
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
    app: {},
  },
} satisfies Meta<typeof RoleDetailPermissionsTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EditableCustomRole: Story = {};

export const SystemRoleReadOnly: Story = {
  args: {
    role: createMockRoleDetail({
      id: "role_admin",
      name: "Admin",
      isSystem: true,
      permissionKeys: permissions.map((p) => p.key),
    }),
    canEdit: false,
  },
};

export const EmptyCatalog: Story = {
  args: {
    permissions: [],
  },
};
