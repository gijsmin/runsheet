import { WorkspaceSide } from "@runsheet/ui/components/layout/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RoleCreatePane } from "@/modules/workspaces/roles/components/role-create-drawer";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.roles.view",
    "workspace.roles.create",
  ],
});

const meta = {
  title: "Dashboard/Roles/RoleCreateDrawer",
  component: RoleCreatePane,
  args: {
    workspace: ownerWorkspace,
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
} satisfies Meta<typeof RoleCreatePane>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CreateNewWorkspaceRole: Story = {};

export const CreateNewEventRole: Story = {
  args: {
    initialScope: "event",
  },
};

export const DuplicateFromSource: Story = {
  args: {
    sourceId: "role_admin",
  },
};
