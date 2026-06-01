import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { GuestlistsView } from "@/modules/guestlists/components/guestlists-view";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockGuestlist } from "@/storybook/mocks/factories";
import {
  expectWorkspaceCloseButton,
  expectWorkspaceListOnly,
  expectWorkspaceMobileDetail,
  expectWorkspaceMobileList,
  expectWorkspaceSplit,
  queryMainPane,
} from "@/storybook/workspace-pane-assertions";

const baseGuestlists = [
  createMockGuestlist(),
  createMockGuestlist({
    id: "guestlist_press",
    name: "Press",
    slug: "press",
    codePrefix: "PRS",
    description: "Journalists and creators.",
    color: "#EB5757",
    sortOrder: 1,
    customFields: [],
  }),
  createMockGuestlist({
    id: "guestlist_crew",
    name: "Crew",
    slug: "crew",
    codePrefix: "CRW",
    description: "Production and AV team.",
    color: "#15824B",
    sortOrder: 2,
    customFields: [],
  }),
  createMockGuestlist({
    id: "guestlist_archived",
    name: "Archived Sponsors",
    slug: "archived-sponsors",
    codePrefix: "ARC",
    status: "ARCHIVED",
    sortOrder: 3,
    customFields: [],
  }),
];

const vipGuestlist = baseGuestlists[0] as ReturnType<
  typeof createMockGuestlist
>;
const activeGuestlists = baseGuestlists.filter((g) => g.status === "ACTIVE");

const baseArgs = {
  workspaceSlug: "runsheet",
  eventName: "Spring Gala 2026",
  isArchived: false,
  canView: true,
  viewOnly: false,
  hasGuestlists: true,
  canCreate: true,
  canUpdate: true,
  canArchive: true,
  canRestore: true,
  canReorder: true,
  canReadFields: true,
  canManageFields: true,
  customFieldsEnabled: true,
  guestlists: baseGuestlists,
  filteredGuestlists: activeGuestlists,
  selectedGuestlist: vipGuestlist,
  activeGuestlistId: vipGuestlist.id,
  detailMode: { kind: "edit" as const, guestlist: vipGuestlist },
  tab: "details" as const,
  activeCount: 3,
  archivedCount: 1,
  filter: "active" as const,
  search: "",
  limit: 5 as number | null,
  limitReached: false,
  fetching: false,
  hasError: false,
  fieldDrawer: { kind: "closed" as const },
  pendingDiscardOpen: false,
  onSearchChange: fn(),
  onFilterChange: fn(),
  onSelectGuestlist: fn(),
  onStartCreate: fn(),
  onArchiveGuestlist: fn(),
  onRestoreGuestlist: fn(),
  onReorderGuestlists: fn(),
  onCancelCreate: fn(),
  onCloseEditor: fn(),
  onChangeTab: fn(),
  onCreateGuestlist: fn(),
  onUpdateGuestlist: fn(),
  onDirtyChange: fn(),
  onOpenFieldCreateDrawer: fn(),
  onOpenFieldEditDrawer: fn(),
  onArchiveField: fn(),
  onRestoreField: fn(),
  onReorderFields: fn(),
  onCreateFieldFromDrawer: fn(),
  onUpdateFieldFromDrawer: fn(),
  onArchiveFieldFromDrawer: fn(),
  onRestoreFieldFromDrawer: fn(),
  onCloseFieldDrawer: fn(),
  onDiscardOpenChange: fn(),
  onConfirmDiscard: fn(),
  onCancelDiscard: fn(),
};

const meta = {
  title: "Dashboard/Guestlists/GuestlistsView",
  component: GuestlistsView,
  args: baseArgs,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof GuestlistsView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Desktop list-only canvas: one `WorkspaceMain[data-pane="main"]`, no side. */
export const ListOnly: Story = {
  args: {
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

/** Desktop split canvas while creating a new guestlist. */
export const Create: Story = {
  args: {
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "create" },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

/** Desktop split canvas editing a guestlist on the Details tab. */
export const EditDetails: Story = {
  args: {
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

/** Desktop split canvas editing a guestlist on the Custom Fields tab. */
export const EditFields: Story = {
  args: {
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
    tab: "fields",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
  },
};

/** Invalid guestlist id: the detail pane shows a not-found card, no crash. */
export const InvalidGuestlist: Story = {
  args: {
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "not-found" },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expect(canvasElement.textContent).toMatch(/not found/i);
  },
};

/** Wide canvas at 1440px: the side stays capped, the main pane keeps width. */
export const WideEdit: Story = {
  args: {
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    const mainWidth =
      queryMainPane(canvasElement)?.getBoundingClientRect().width ?? 0;
    expect(mainWidth).toBeGreaterThan(400);
  },
};

/** Mobile (414px) list-only view: one `WorkspaceMain[data-pane="main"]`. */
export const MobileList: Story = {
  args: {
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceMobileList(canvasElement);
  },
};

/** Mobile (414px) editor view: one `WorkspaceMain[data-pane="detail"]`. */
export const MobileDetail: Story = {
  args: {
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceMobileDetail(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

export const Empty: Story = {
  args: {
    guestlists: [],
    filteredGuestlists: [],
    selectedGuestlist: null,
    activeGuestlistId: null,
    detailMode: { kind: "empty" },
    hasGuestlists: false,
    activeCount: 0,
    archivedCount: 0,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const Loading: Story = {
  args: {
    fetching: true,
    guestlists: [],
    filteredGuestlists: [],
    selectedGuestlist: null,
    activeGuestlistId: null,
    detailMode: { kind: "empty" },
    hasGuestlists: false,
    activeCount: 0,
    archivedCount: 0,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const ErrorState: Story = {
  args: {
    hasError: true,
    fetching: false,
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const LimitReached: Story = {
  args: {
    limit: 3,
    limitReached: true,
    canCreate: false,
    activeCount: 3,
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "empty" },
  },
  parameters: {
    viewport: { defaultViewport: "desktopLg" },
    app: { route: STORYBOOK_ROUTE },
  },
};

export const ViewOnly: Story = {
  args: {
    viewOnly: true,
    canCreate: false,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
    canManageFields: false,
    activeGuestlistId: null,
    selectedGuestlist: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const Archived: Story = {
  args: {
    isArchived: true,
    canCreate: false,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
    canManageFields: false,
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const UnsavedChanges: Story = {
  args: {
    activeGuestlistId: vipGuestlist.id,
    selectedGuestlist: vipGuestlist,
    detailMode: { kind: "edit", guestlist: vipGuestlist },
    pendingDiscardOpen: true,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const NoViewPermission: Story = {
  args: {
    canView: false,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};
