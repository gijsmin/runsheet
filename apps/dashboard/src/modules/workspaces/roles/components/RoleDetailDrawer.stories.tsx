import { WorkspaceSide } from "@runsheet/ui/components/layout/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RoleDetailPane } from "@/modules/workspaces/roles/components/role-detail-drawer";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockRoleDetail,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.roles.view",
    "workspace.roles.create",
    "workspace.roles.update",
    "workspace.roles.delete",
    "workspace.roles.permissions.update",
  ],
});

const role = createMockRoleDetail({
  id: "role_admin",
  name: "Admin",
  description: "Can manage workspace settings.",
});

const meta = {
  title: "Dashboard/Roles/RoleDetailDrawer",
  component: RoleDetailPane,
  args: {
    workspace: ownerWorkspace,
    roleId: role.id,
    tab: "overview",
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex h-screen bg-sidebar p-3">
        <WorkspaceSide className="w-[36rem] xl:w-[42rem]">
          <Story />
        </WorkspaceSide>
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    app: {
      route: STORYBOOK_ROUTE,
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof RoleDetailPane>;

export default meta;

type Story = StoryObj<typeof meta>;

// useRoleDetail / usePermissionCatalog queries bypass via Storybook's MSW
// onUnhandledRequest: "bypass" setup. The drawer renders its loading-then-
// error states; these stories document that mounted shape rather than the
// fully-populated drawer (which is exercised by the tab stories below).

export const LoadingState: Story = {};

export const PermissionsTabRoute: Story = {
  args: {
    tab: "permissions",
  },
};

export const AssignedUsersTabRoute: Story = {
  args: {
    tab: "assigned-users",
  },
};
