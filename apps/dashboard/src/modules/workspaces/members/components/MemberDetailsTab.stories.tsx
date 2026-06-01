import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MemberDetailsTab } from "@/modules/workspaces/members/components/member-details-tab";
import {
  createMockWorkspace,
  createMockWorkspaceMember,
  createMockWorkspaceRole,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  role: createMockWorkspaceRole({
    id: "role_owner",
    name: "Owner",
    key: "owner",
  }),
  permissions: [
    "workspace.view",
    "workspace.update",
    "workspace.members.view",
    "workspace.members.update",
    "workspace.members.remove",
    "workspace.roles.view",
    "event.members.manage",
  ],
});

const ownerMember = createMockWorkspaceMember({
  id: "membership_owner",
  firstName: "Casey",
  lastName: "Owner",
  email: "casey.owner@example.com",
  roleId: "role_owner",
  roleName: "Owner",
  roleKey: "owner",
});

const adminMember = createMockWorkspaceMember({
  id: "membership_admin",
  firstName: "Alex",
  lastName: "Riley",
  email: "alex.riley@example.com",
  roleId: "role_admin",
  roleName: "Admin",
  roleKey: "admin",
});

const meta = {
  title: "Dashboard/Members/MemberDetailsTab",
  component: MemberDetailsTab,
  args: {
    workspace: ownerWorkspace,
    member: adminMember,
    viewerId: ownerMember.user.id,
    activeOwnerCount: 1,
    onSuccess: fn(),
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
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof MemberDetailsTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AsOwnerViewingAdmin: Story = {};

export const ViewingSelf: Story = {
  args: {
    member: ownerMember,
  },
};
