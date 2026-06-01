import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemberActivityTab } from "@/modules/workspaces/members/components/member-activity-tab";
import {
  createMockWorkspace,
  createMockWorkspaceMember,
} from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  permissions: [
    "workspace.view",
    "workspace.members.view",
    "workspace.roles.view",
    "activity.view",
  ],
});

const member = createMockWorkspaceMember({
  id: "membership_admin",
  firstName: "Alex",
  lastName: "Riley",
  email: "alex.riley@example.com",
  roleId: "role_admin",
  roleName: "Admin",
  roleKey: "admin",
});

const meta = {
  title: "Dashboard/Members/MemberActivityTab",
  component: MemberActivityTab,
  args: {
    workspace,
    workspaceMembershipId: member.id,
    members: [member],
    invitations: [],
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-1 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {
      workspace,
    },
  },
} satisfies Meta<typeof MemberActivityTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EmptyActivity: Story = {};
