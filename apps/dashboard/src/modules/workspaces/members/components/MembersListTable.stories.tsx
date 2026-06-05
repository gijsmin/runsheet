import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentProps } from "react";
import {
  MemberEventAccessCell,
  MemberMobileRow,
  MemberRoleBadge,
  MemberStatusBadge,
} from "@/modules/workspaces/members/components/members-list-table";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";

const now = "2026-05-25T10:00:00.000Z";

const workspaceRole = {
  id: "role_admin",
  name: "Admin",
  description: "Can manage workspace settings.",
  key: "admin",
  scope: "WORKSPACE" as const,
  isSystem: true,
  permissions: [{ key: "workspace.members.view" }],
};

const eventRole = {
  id: "role_event_manager",
  name: "Event Manager",
  description: "Can manage assigned events.",
  key: "event_manager",
  scope: "EVENT",
  permissions: [{ key: "event.view" }],
};

const user = {
  id: "usr_admin",
  email: "admin@example.com",
  firstName: "Admin",
  lastName: "User",
  language: "EN" as const,
  timezone: "Europe/Amsterdam",
  emailVerifiedAt: "2026-01-01T09:00:00.000Z",
  googleIdentity: null,
  avatar: null,
  pendingEmailChange: null,
};

const activeMemberRow = {
  kind: "member",
  id: "member_admin",
  name: "Admin User",
  email: "admin@example.com",
  roleId: workspaceRole.id,
  roleName: workspaceRole.name,
  status: "active",
  createdAt: now,
  eventAccess: "all-events",
  eventAccessCount: 3,
  member: {
    id: "member_admin",
    status: "ACTIVE",
    title: null,
    joinedAt: "2026-01-01T09:00:00.000Z",
    removedAt: null,
    createdAt: now,
    updatedAt: now,
    user,
    role: workspaceRole,
    eventAccessSummary: {
      allEvents: true,
      specificEventCount: 0,
    },
    invitedBy: null,
    eventMemberships: [],
  },
} satisfies MembersListRow;

const pendingInvitationRow = {
  kind: "invitation",
  id: "invite_ops",
  name: "operations.manager.with.a.long.email@example-very-long-domain.invalid",
  email:
    "operations.manager.with.a.long.email@example-very-long-domain.invalid",
  roleId: workspaceRole.id,
  roleName: workspaceRole.name,
  status: "pending",
  createdAt: now,
  eventAccess: "specific-events",
  eventAccessCount: 2,
  invitation: {
    id: "invite_ops",
    email:
      "operations.manager.with.a.long.email@example-very-long-domain.invalid",
    expiresAt: "2026-06-01T10:00:00.000Z",
    acceptedAt: null,
    revokedAt: null,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
    role: workspaceRole,
    eventAccessSummary: {
      allEvents: false,
      specificEventCount: 2,
    },
    eventGrants: [],
    invitedBy: user,
  },
} satisfies MembersListRow;

const meta = {
  title: "Dashboard/Members/MembersListTable",
  component: MemberMobileRow,
  args: {
    row: activeMemberRow,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(38rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof MemberMobileRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ActiveMemberMobileRow: Story = {};

export const PendingInvitationMobileRow: Story = {
  args: {
    row: pendingInvitationRow,
  },
};

export const NoEventAccessMobileRow: Story = {
  args: {
    row: {
      ...activeMemberRow,
      eventAccess: "no-event-access",
      eventAccessCount: 0,
    },
  },
};

export const LongContentMobileRow: Story = {
  args: {
    row: {
      ...activeMemberRow,
      name: "Alexandra Operations-Lead With A Very Long Display Name",
      email: "alexandra.operations.lead@example-very-long-domain.invalid",
    },
  },
};

export const StatusBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <MemberStatusBadge status="active" />
      <MemberStatusBadge status="pending" />
    </div>
  ),
};

export const RoleBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <MemberRoleBadge roleName="Owner" roleKey="owner" />
      <MemberRoleBadge roleName="Admin" roleKey="admin" />
      <MemberRoleBadge
        roleName="Custom production access reviewer"
        roleKey="custom"
      />
    </div>
  ),
};

export const EventAccessStates: Story = {
  render: () => {
    const states: ComponentProps<typeof MemberEventAccessCell>[] = [
      {
        eventAccess: "all-events",
        eventAccessCount: 3,
        roleName: "Owner",
      },
      {
        eventAccess: "specific-events",
        eventAccessCount: 2,
        roleName: eventRole.name,
      },
      {
        eventAccess: "no-event-access",
        eventAccessCount: 0,
        roleName: "Viewer",
      },
      {
        eventAccess: "unavailable",
        eventAccessCount: 0,
        roleName: "Pending role",
      },
    ];

    return (
      <div className="grid gap-4">
        {states.map((state) => (
          <MemberEventAccessCell key={state.eventAccess} {...state} />
        ))}
      </div>
    );
  },
};
