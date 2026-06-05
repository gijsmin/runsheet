import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MembersListView } from "@/modules/workspaces/members/components/members-list-view";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";
import {
  STORYBOOK_ROUTE,
  STORYBOOK_WORKSPACE_PERMISSIONS,
} from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";
import {
  expectWorkspaceCloseButton,
  expectWorkspaceListOnly,
  expectWorkspaceSplit,
} from "@/storybook/workspace-pane-assertions";

const now = "2026-05-25T10:00:00.000Z";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
  permissions: [...STORYBOOK_WORKSPACE_PERMISSIONS],
});

const adminRole = {
  id: "role_admin",
  name: "Admin",
  description: "Manage workspace.",
  key: "admin",
  scope: "WORKSPACE" as const,
  isSystem: true,
  permissions: [],
};

const viewerRole = {
  id: "role_viewer",
  name: "Viewer",
  description: "Read-only access.",
  key: "viewer",
  scope: "WORKSPACE" as const,
  isSystem: true,
  permissions: [],
};

const adminUser = {
  id: "usr_admin",
  email: "ada@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  language: "EN" as const,
  timezone: "Europe/Amsterdam",
  emailVerifiedAt: now,
  googleIdentity: null,
  avatar: null,
  pendingEmailChange: null,
};

const viewerUser = {
  id: "usr_viewer",
  email: "alex@example.com",
  firstName: "Alex",
  lastName: "Vega",
  language: "EN" as const,
  timezone: "Europe/Amsterdam",
  emailVerifiedAt: now,
  googleIdentity: null,
  avatar: null,
  pendingEmailChange: null,
};

const memberRows: MembersListRow[] = [
  {
    kind: "member",
    id: "mem_admin",
    name: "Ada Lovelace",
    email: "ada@example.com",
    roleId: adminRole.id,
    roleName: adminRole.name,
    status: "active",
    createdAt: now,
    eventAccess: "all-events",
    eventAccessCount: 4,
    member: {
      id: "mem_admin",
      status: "ACTIVE",
      title: null,
      joinedAt: "2026-01-12T09:00:00.000Z",
      removedAt: null,
      createdAt: now,
      updatedAt: now,
      user: adminUser,
      role: adminRole,
      eventAccessSummary: { allEvents: true, specificEventCount: 0 },
      invitedBy: null,
      eventMemberships: [],
    },
  },
  {
    kind: "member",
    id: "mem_viewer",
    name: "Alex Vega",
    email: "alex@example.com",
    roleId: viewerRole.id,
    roleName: viewerRole.name,
    status: "active",
    createdAt: now,
    eventAccess: "specific-events",
    eventAccessCount: 2,
    member: {
      id: "mem_viewer",
      status: "ACTIVE",
      title: null,
      joinedAt: "2026-02-04T09:00:00.000Z",
      removedAt: null,
      createdAt: now,
      updatedAt: now,
      user: viewerUser,
      role: viewerRole,
      eventAccessSummary: { allEvents: false, specificEventCount: 2 },
      invitedBy: null,
      eventMemberships: [],
    },
  },
  {
    kind: "invitation",
    id: "inv_ops",
    name: "ops@example.com",
    email: "ops@example.com",
    roleId: viewerRole.id,
    roleName: viewerRole.name,
    status: "pending",
    createdAt: now,
    eventAccess: "specific-events",
    eventAccessCount: 1,
    invitation: {
      id: "inv_ops",
      email: "ops@example.com",
      expiresAt: "2026-06-01T10:00:00.000Z",
      acceptedAt: null,
      revokedAt: null,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
      role: viewerRole,
      eventAccessSummary: { allEvents: false, specificEventCount: 1 },
      eventGrants: [],
      invitedBy: adminUser,
    },
  },
];

const baseArgs = {
  workspace,
  viewerId: adminUser.id,
  rows: memberRows,
  totalRowCount: memberRows.length,
  isInitialLoading: false,
  error: null,
  search: DEFAULT_MEMBER_LIST_FILTERS,
  selectedRowId: null,
  isFiltered: false,
  canInvite: true,
  roles: [adminRole, viewerRole],
  detailPane: null,
  detailActive: false,
  onSearchChange: fn(),
  onRefetch: fn(),
  onInviteSuccess: fn(),
};

const meta = {
  title: "Dashboard/Members/MembersListView",
  component: MembersListView,
  args: baseArgs,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof MembersListView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** List-only workspace canvas: a single `WorkspaceMain` pane (no `WorkspaceSide`,
 *  the member detail drawer is a separate route-driven `Sheet`). */
export const Default: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

export const Empty: Story = {
  args: {
    rows: [],
    totalRowCount: 0,
  },
};

export const Loading: Story = {
  args: {
    rows: [],
    totalRowCount: 0,
    isInitialLoading: true,
  },
};

export const FilteredNoResults: Story = {
  args: {
    rows: [],
    totalRowCount: memberRows.length,
    isFiltered: true,
    search: {
      ...DEFAULT_MEMBER_LIST_FILTERS,
      search: "nobody",
    },
  },
};

export const ReadOnly: Story = {
  args: {
    canInvite: false,
  },
};

/** Desktop master-detail: the list `WorkspaceMain` plus a capped
 *  `WorkspaceSide` detail pane (the member/invitation detail). */
export const DetailOpen: Story = {
  args: {
    detailActive: true,
    selectedRowId: "member:mem_admin",
    detailPane: (
      <>
        <div className="flex shrink-0 items-center justify-between border-border-1 border-b px-5 py-3">
          <span className="font-semibold text-sm">Ada Lovelace</span>
          <WorkspaceCloseButton onClick={fn()} label="Close" />
        </div>
        <WorkspacePaneBody className="p-5 text-sm text-text-2">
          Member detail content
        </WorkspacePaneBody>
      </>
    ),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};
