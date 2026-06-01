import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  type RoleRow,
  RoleTable,
  RoleTableSkeleton,
} from "@/modules/workspaces/roles/components/roles-settings-table";

const now = "2026-05-25T10:00:00.000Z";

const permissionCatalog = [
  { key: "workspace.view" },
  { key: "workspace.update" },
  { key: "workspace.members.view" },
  { key: "workspace.members.invite" },
  { key: "roles.manage" },
  { key: "event.view" },
  { key: "event.update" },
  { key: "guestlist.view" },
  { key: "guestlist.update" },
];

const permission = (
  key: string,
  category: string,
): RoleRow["permissions"][number] => ({
  key,
  label: key,
  description: `Allows ${key}.`,
  category,
});

const createRole = (overrides: Partial<RoleRow> = {}): RoleRow => ({
  id: "role_owner",
  scope: "WORKSPACE",
  isSystem: true,
  key: "owner",
  name: "Owner",
  description: "Full workspace administration.",
  permissions: [
    permission("workspace.view", "workspace"),
    permission("workspace.update", "workspace"),
    permission("workspace.members.view", "members"),
    permission("workspace.members.invite", "members"),
    permission("roles.manage", "roles"),
  ],
  assignedMemberCount: 3,
  isDeleted: false,
  createdAt: now,
  updatedAt: now,
  group: "system",
  ...overrides,
});

const systemRows = [
  createRole(),
  createRole({
    id: "role_admin",
    key: "admin",
    name: "Admin",
    description: "Manage most workspace settings and members.",
    assignedMemberCount: 5,
  }),
];

const customRows = [
  createRole({
    id: "role_production",
    key: "production_lead",
    name: "Production Lead",
    description: "Coordinates event operations and guestlist access.",
    isSystem: false,
    assignedMemberCount: 8,
    group: "custom",
    permissions: [
      permission("event.view", "events"),
      permission("event.update", "events"),
      permission("guestlist.view", "guestlists"),
      permission("guestlist.update", "guestlists"),
      permission("attendee.view", "attendees"),
      permission("attendee.create", "attendees"),
      permission("item.assign", "items"),
    ],
  }),
];

const meta = {
  title: "Dashboard/Roles/RolesSettingsTable",
  component: RoleTable,
  args: {
    workspaceSlug: "demo",
    selectedRoleId: null,
    systemRows,
    customRows,
    permissionCatalog,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(64rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {
      route: "/demo/settings/roles",
    },
  },
} satisfies Meta<typeof RoleTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SelectedRole: Story = {
  args: {
    selectedRoleId: "role_production",
  },
};

export const EmptyCustomRoles: Story = {
  args: {
    customRows: [],
  },
};

export const LongRoleContent: Story = {
  args: {
    customRows: [
      createRole({
        id: "role_long",
        key: "front_of_house_shift_supervisor",
        name: "Front-of-House Shift Supervisor With Limited Event Review Access",
        description:
          "A custom role with deliberately long copy so the table can be checked for wrapping and truncation.",
        isSystem: false,
        assignedMemberCount: 12,
        group: "custom",
      }),
    ],
  },
};

export const Loading: Story = {
  render: () => <RoleTableSkeleton />,
};
