import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
import type { TransferOwnershipRole } from "@/modules/workspaces/members/lib/transfer-ownership";
import { TransferOwnershipSettingsDialog } from "@/modules/workspaces/settings/components/transfer-ownership-settings-dialog";
import {
  createMockWorkspace,
  createMockWorkspaceRole,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
  role: createMockWorkspaceRole({
    id: "role_owner",
    name: "Owner",
    key: "owner",
  }),
});

const buildTarget = (
  overrides: Partial<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    roleId: string;
    roleName: string;
    roleKey: string;
  }> = {},
): WorkspaceMemberDetail => {
  const data = {
    id: "membership_admin",
    firstName: "Alex",
    lastName: "Riley",
    email: "alex.riley@northstar.example",
    roleId: "role_admin",
    roleName: "Admin",
    roleKey: "admin",
    ...overrides,
  };
  return {
    id: data.id,
    status: "ACTIVE",
    joinedAt: "2026-01-01T09:00:00.000Z",
    user: {
      id: `user_${data.id}`,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
    },
    role: {
      id: data.roleId,
      name: data.roleName,
      key: data.roleKey,
    },
  } as unknown as WorkspaceMemberDetail;
};

const roles: TransferOwnershipRole[] = [
  {
    id: "role_admin",
    name: "Admin",
    key: "admin",
    scope: "WORKSPACE",
    isDeleted: false,
  },
  {
    id: "role_event_creator",
    name: "Event creator",
    key: "event_creator",
    scope: "WORKSPACE",
    isDeleted: false,
  },
];

const meta = {
  title: "Dashboard/WorkspaceSettings/TransferOwnershipSettingsDialog",
  component: TransferOwnershipSettingsDialog,
  args: {
    workspace: ownerWorkspace,
    targets: [buildTarget()],
    roles,
    open: true,
    onOpenChange: fn(),
    onSuccess: fn(),
  },
  parameters: {
    layout: "centered",
    app: {
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof TransferOwnershipSettingsDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SingleTarget: Story = {};

export const MultipleTargets: Story = {
  args: {
    targets: [
      buildTarget(),
      buildTarget({
        id: "membership_event_creator",
        firstName: "Jordan",
        lastName: "Park",
        email: "jordan.park@northstar.example",
        roleId: "role_event_creator",
        roleName: "Event creator",
        roleKey: "event_creator",
      }),
      buildTarget({
        id: "membership_guestlist_manager",
        firstName: "Sam",
        lastName: "Liu",
        email: "sam.liu@northstar.example",
        roleId: "role_guestlist_manager",
        roleName: "Guestlist manager",
        roleKey: "guestlist_manager",
      }),
    ],
  },
};

export const NoEligibleTargets: Story = {
  args: {
    targets: [],
  },
};

export const NoEligibleRoles: Story = {
  args: {
    roles: [],
  },
};
