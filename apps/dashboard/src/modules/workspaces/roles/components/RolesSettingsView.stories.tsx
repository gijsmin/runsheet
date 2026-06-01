import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { WorkspaceRoleRow } from "@/modules/workspaces/roles/api/use-roles";
import type { RoleRow } from "@/modules/workspaces/roles/components/roles-settings-table";
import { RolesSettingsView } from "@/modules/workspaces/roles/components/roles-settings-view";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";
import {
  expectWorkspaceListOnly,
  expectWorkspaceSplit,
} from "@/storybook/workspace-pane-assertions";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const now = "2026-05-25T10:00:00.000Z";

const baseRole = (
  overrides: Partial<WorkspaceRoleRow> & Pick<WorkspaceRoleRow, "id" | "name">,
): WorkspaceRoleRow => ({
  id: overrides.id,
  name: overrides.name,
  description: overrides.description ?? null,
  key: overrides.key ?? null,
  scope: overrides.scope ?? "WORKSPACE",
  isSystem: overrides.isSystem ?? true,
  isDeleted: overrides.isDeleted ?? false,
  assignedMemberCount: overrides.assignedMemberCount ?? 0,
  updatedAt: overrides.updatedAt ?? now,
  createdAt: overrides.createdAt ?? now,
  permissions: overrides.permissions ?? [],
});

const ownerSystem: RoleRow = {
  ...baseRole({
    id: "role_owner",
    name: "Owner",
    description: "Full control of workspace settings, members, and billing.",
    key: "owner",
    isSystem: true,
    assignedMemberCount: 2,
  }),
  group: "system",
};

const adminSystem: RoleRow = {
  ...baseRole({
    id: "role_admin",
    name: "Admin",
    description: "Manage members, events, and most settings.",
    key: "admin",
    isSystem: true,
    assignedMemberCount: 4,
  }),
  group: "system",
};

const viewerSystem: RoleRow = {
  ...baseRole({
    id: "role_viewer",
    name: "Viewer",
    description: "Read-only access.",
    key: "viewer",
    isSystem: true,
    assignedMemberCount: 8,
  }),
  group: "system",
};

const customRole: RoleRow = {
  ...baseRole({
    id: "role_volunteer",
    name: "Volunteer coordinator",
    description: "Manages volunteer scheduling.",
    isSystem: false,
    assignedMemberCount: 3,
  }),
  group: "custom",
};

const allVisibleRoles: WorkspaceRoleRow[] = [
  ownerSystem,
  adminSystem,
  viewerSystem,
  customRole,
];

const meta = {
  title: "Dashboard/Roles/RolesSettingsView",
  component: RolesSettingsView,
  args: {
    workspaceSlug: workspace.slug,
    scope: "WORKSPACE",
    onScopeChange: fn(),
    scopeCounts: { WORKSPACE: 4, EVENT: 2 },
    search: "",
    onSearchChange: fn(),
    typeFilter: "all",
    onTypeFilterChange: fn(),
    sort: "name",
    onSortChange: fn(),
    typeCounts: { all: 4, system: 3, custom: 1 },
    visibleRoles: allVisibleRoles,
    systemRows: [ownerSystem, adminSystem, viewerSystem],
    customRows: [customRole],
    isFiltered: false,
    isInitialLoading: false,
    hasError: false,
    permissionCatalog: [
      { key: "workspace.members.view" },
      { key: "workspace.members.invite" },
    ],
    selectedRoleId: null,
    totalScopeRoles: 4,
    canCreate: true,
    detailPane: null,
    detailActive: false,
    onRetry: fn(),
    onClearFilters: fn(),
  },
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
} satisfies Meta<typeof RolesSettingsView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** List-only workspace canvas: a single `WorkspaceMain` pane (the role detail is
 *  a separate route-driven `WorkspaceSide`). */
export const Default: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

/** Split canvas: list main pane plus the role detail `WorkspaceSide`. */
export const DetailOpen: Story = {
  args: {
    selectedRoleId: "role_admin",
    detailActive: true,
    detailPane: <div className="p-5 text-sm text-text-2">Role detail pane</div>,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
  },
};

export const Loading: Story = {
  args: {
    isInitialLoading: true,
    visibleRoles: [],
    systemRows: [],
    customRows: [],
  },
};

export const EmptyCustomRoles: Story = {
  args: {
    scope: "WORKSPACE",
    visibleRoles: [],
    systemRows: [],
    customRows: [],
    totalScopeRoles: 0,
    typeFilter: "custom",
    typeCounts: { all: 0, system: 0, custom: 0 },
    isFiltered: false,
  },
};

export const FilteredNoResults: Story = {
  args: {
    visibleRoles: [],
    systemRows: [],
    customRows: [],
    isFiltered: true,
    search: "nobody",
  },
};

export const ReadOnly: Story = {
  args: {
    canCreate: false,
  },
};

export const WithError: Story = {
  args: {
    hasError: true,
  },
};
