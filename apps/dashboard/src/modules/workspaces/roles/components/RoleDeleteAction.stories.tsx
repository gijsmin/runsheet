import type { Meta, StoryObj } from "@storybook/react-vite";
import { RoleDeleteAction } from "@/modules/workspaces/roles/components/role-delete-action";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockRoleDetail,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.roles.view",
    "workspace.roles.delete",
  ],
});

const meta = {
  title: "Dashboard/Roles/RoleDeleteAction",
  component: RoleDeleteAction,
  args: {
    workspace: ownerWorkspace,
    role: createMockRoleDetail({
      id: "role_event_creator",
      name: "Event creator",
      isSystem: false,
      assignedMemberCount: 0,
    }),
  },
  decorators: [
    (Story) => (
      <div className="flex justify-end p-4">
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
} satisfies Meta<typeof RoleDeleteAction>;

export default meta;

type Story = StoryObj<typeof meta>;

export const UnassignedRole: Story = {};

export const RoleWithAssignments: Story = {
  args: {
    role: createMockRoleDetail({
      id: "role_event_creator",
      name: "Event creator",
      isSystem: false,
      assignedMemberCount: 4,
    }),
  },
};
