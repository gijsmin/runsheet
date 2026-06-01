import { WorkspaceSide } from "@runsheet/ui/components/layout/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MemberDrawerFrame } from "@/modules/workspaces/members/components/member-detail-drawer";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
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
    "activity.view",
    "event.members.manage",
  ],
});

const viewerMember = createMockWorkspaceMember({
  id: "membership_viewer",
  firstName: "Viewer",
  lastName: "Account",
  email: "viewer@example.com",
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

const members = [viewerMember, adminMember];

const meta = {
  title: "Dashboard/Members/MemberDetailDrawer",
  component: MemberDrawerFrame,
  args: {
    workspace: ownerWorkspace,
    workspaceMembershipId: adminMember.id,
    viewerId: viewerMember.user.id,
    activeTab: "details",
    onClose: fn(),
    member: adminMember,
    members,
    invitations: [],
    activeOwnerCount: 1,
    onRefetch: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex h-screen bg-sidebar p-3">
        <WorkspaceSide className="w-full lg:max-w-xl xl:max-w-2xl">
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
} satisfies Meta<typeof MemberDrawerFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DetailsTab: Story = {};

export const ActivityTab: Story = {
  args: {
    activeTab: "activity",
  },
};

export const ViewingSelf: Story = {
  args: {
    workspaceMembershipId: viewerMember.id,
    member: viewerMember,
  },
};

export const MemberNotFound: Story = {
  args: {
    workspaceMembershipId: "membership_missing",
    member: null,
  },
};
