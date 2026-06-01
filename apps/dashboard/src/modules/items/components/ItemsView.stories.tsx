import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemsView } from "@/modules/items/components/items-view";
import {
  DETAIL_MAX_WIDTH,
  expectWorkspaceCloseButton,
  expectWorkspaceListOnly,
  expectWorkspaceMobileDetail,
  expectWorkspaceMobileList,
  expectWorkspaceSplit,
  queryMainPane,
  querySidePane,
} from "@/storybook/workspace-pane-assertions";

const createItem = (overrides: Partial<ItemRecord> = {}): ItemRecord => ({
  id: "item_vip_wristband",
  name: "VIP Wristband",
  description: "Access credential for VIP guest areas.",
  category: "ACCESS",
  appliesToMode: "NOT_DATE_SPECIFIC",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  color: "#5E6AD2",
  icon: "wristband",
  sortOrder: 0,
  status: "ACTIVE",
  dates: [],
  targetGuestlists: [
    { id: "guestlist_vip", name: "VIP Guests", status: "ACTIVE" },
  ],
  dateLimits: [],
  createdAt: "2026-05-01T10:00:00.000Z",
  updatedAt: "2026-05-01T10:00:00.000Z",
  ...overrides,
});

const items: ItemRecord[] = [
  createItem(),
  createItem({
    id: "item_meal",
    name: "Crew Meal Voucher",
    category: "VOUCHER",
    assignmentScope: "ORDERS",
    quantityLimitMode: "TOTAL",
    quantityLimit: 250,
    color: "#0F766E",
    icon: "ticket",
    sortOrder: 1,
  }),
  createItem({
    id: "item_forklift",
    name: "Forklift",
    category: "EQUIPMENT",
    assignmentScope: "OPERATIONAL",
    quantityLimitMode: "PER_DATE",
    quantityLimit: null,
    color: "#475567",
    icon: "forklift",
    sortOrder: 2,
  }),
  createItem({
    id: "item_archived",
    name: "Archived Parking Pass",
    category: "LOGISTICS",
    status: "ARCHIVED",
    quantityLimitMode: "TOTAL",
    quantityLimit: 120,
    color: "#64748B",
    icon: "car",
    sortOrder: 3,
  }),
];

const activeItems = items.filter((item) => item.status === "ACTIVE");

const eventDates = [
  {
    id: "date-fri",
    startsAt: "2026-06-21T10:00:00.000Z",
    endsAt: "2026-06-21T23:00:00.000Z",
    name: null,
  },
  {
    id: "date-sat",
    startsAt: "2026-06-22T10:00:00.000Z",
    endsAt: "2026-06-22T23:00:00.000Z",
    name: null,
  },
  {
    id: "date-sun",
    startsAt: "2026-06-23T10:00:00.000Z",
    endsAt: "2026-06-23T23:00:00.000Z",
    name: null,
  },
];

const guestlists = [
  {
    id: "guestlist_vip",
    name: "VIP Guests",
    color: "#5E6AD2",
    activeCount: 84,
  },
  { id: "guestlist_press", name: "Press", color: "#EB5757", activeCount: 28 },
  { id: "guestlist_crew", name: "Crew", color: "#10B981", activeCount: 96 },
];

const baseArgs = {
  canView: true,
  isArchived: false,
  viewOnly: false,
  hasItems: true,
  canCreate: true,
  canUpdate: true,
  canArchive: true,
  canRestore: true,
  canReorder: true,
  allItems: items,
  filteredItems: activeItems,
  activeItemId: items[0]?.id ?? null,
  detailMode: { kind: "edit" as const, item: items[0] as ItemRecord },
  tab: "details" as const,
  filter: "active" as const,
  search: "",
  fetching: false,
  hasError: false,
  pendingDiscardOpen: false,
  eventDates,
  guestlists,
  onSearchChange: fn(),
  onFilterChange: fn(),
  onSelectItem: fn(),
  onStartCreate: fn(),
  onArchiveItem: fn(),
  onRestoreItem: fn(),
  onReorderItems: fn(),
  onCancelCreate: fn(),
  onCloseEditor: fn(),
  onChangeTab: fn(),
  onCreateItem: fn(),
  onUpdateItem: fn(),
  onDirtyChange: fn(),
  onDiscardOpenChange: fn(),
  onCancelDiscard: fn(),
  onConfirmDiscard: fn(),
};

const meta = {
  title: "Dashboard/Items/ItemsView",
  component: ItemsView,
  args: baseArgs,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ItemsView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loaded: Story = {};

export const Empty: Story = {
  args: {
    hasItems: false,
    allItems: [],
    filteredItems: [],
    activeItemId: null,
    detailMode: { kind: "empty" },
  },
};

export const ActiveOnly: Story = {
  args: {
    filter: "active",
    filteredItems: activeItems,
  },
};

export const ArchivedOnly: Story = {
  args: {
    filter: "archived",
    filteredItems: items.filter((item) => item.status === "ARCHIVED"),
  },
};

export const SearchingWithResults: Story = {
  args: {
    search: "voucher",
    filter: "all",
    filteredItems: items.filter((item) =>
      item.name.toLowerCase().includes("voucher"),
    ),
  },
};

export const SearchingNoResults: Story = {
  args: {
    search: "no-match",
    filter: "all",
    filteredItems: [],
  },
};

export const Loading: Story = {
  args: {
    hasItems: false,
    fetching: true,
    allItems: [],
    filteredItems: [],
    activeItemId: null,
    detailMode: { kind: "empty" },
  },
};

export const ErrorState: Story = {
  args: { hasError: true },
};

export const ViewOnly: Story = {
  args: {
    viewOnly: true,
    canCreate: false,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
  },
};

export const CreateFromEmpty: Story = {
  args: {
    hasItems: false,
    allItems: [],
    filteredItems: [],
    activeItemId: null,
    detailMode: { kind: "create" },
  },
};

export const NoViewPermission: Story = {
  args: { canView: false, hasItems: false },
};

const perDateItem: ItemRecord = createItem({
  id: "item_parking",
  name: "Parking Pass",
  category: "LOGISTICS",
  appliesToMode: "SPECIFIC_DATES",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "PER_DATE",
  quantityLimit: null,
  color: "#1E5C7E",
  icon: "car",
  sortOrder: 0,
  dates: [
    {
      id: "date-fri",
      startsAt: "2026-06-21T10:00:00.000Z",
      endsAt: "2026-06-21T23:00:00.000Z",
      name: null,
      isShowDay: true,
    },
    {
      id: "date-sat",
      startsAt: "2026-06-22T10:00:00.000Z",
      endsAt: "2026-06-22T23:00:00.000Z",
      name: null,
      isShowDay: true,
    },
  ],
  dateLimits: [
    { eventDate: { id: "date-fri" }, limit: 60 },
    { eventDate: { id: "date-sat" }, limit: 40 },
  ],
});

const perDateItems: ItemRecord[] = [
  perDateItem,
  ...items.filter((item) => item.id !== perDateItem.id),
];

export const RulesTabSelected: Story = {
  args: {
    allItems: perDateItems,
    filteredItems: perDateItems.filter((item) => item.status === "ACTIVE"),
    activeItemId: perDateItem.id,
    detailMode: { kind: "edit", item: perDateItem },
    tab: "rules",
  },
};

// Expanded fixture set — 8 typed items covering the available category /
// assignment-scope / limit-mode combinations. Used by the layout-contract
// stories below; the existing stories above continue to use the original
// 4-item set unaffected.
const expandedItems: ItemRecord[] = [
  ...items,
  createItem({
    id: "item_artist_wristband",
    name: "Artist Wristband",
    category: "ACCESS",
    assignmentScope: "ATTENDEES",
    quantityLimitMode: "TOTAL",
    quantityLimit: 80,
    color: "#7C3AED",
    icon: "wristband",
    sortOrder: 4,
  }),
  createItem({
    id: "item_press_pass",
    name: "Press Pass",
    category: "ACCESS",
    assignmentScope: "ATTENDEES",
    quantityLimitMode: "TOTAL",
    quantityLimit: 40,
    color: "#EB5757",
    icon: "badge",
    sortOrder: 5,
  }),
  createItem({
    id: "item_radio",
    name: "Two-way Radio",
    category: "EQUIPMENT",
    assignmentScope: "OPERATIONAL",
    quantityLimitMode: "TOTAL",
    quantityLimit: 12,
    color: "#0EA5E9",
    icon: "radio",
    sortOrder: 6,
  }),
  createItem({
    id: "item_catering_token",
    name: "Catering Token",
    category: "VOUCHER",
    assignmentScope: "ORDERS",
    quantityLimitMode: "PER_DATE",
    quantityLimit: null,
    color: "#F59E0B",
    icon: "ticket",
    sortOrder: 7,
  }),
];

const expandedActiveItems = expandedItems.filter(
  (item) => item.status === "ACTIVE",
);

const vipItem = items[0] as ItemRecord;

/** Single-pane list canvas. `WorkspaceRoot` is a transparent `<div>`,
 *  the lone pane is `WorkspaceMain[data-pane="main"]`, and no `WorkspaceSide`
 *  renders in `empty` mode. */
export const ListOnly: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

/** Split canvas while creating a new item. Both panes render as
 *  direct children of the root; the side pane is capped at max-w-xl/2xl. */
export const Create: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: null,
    detailMode: { kind: "create" },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

export const CreateRules: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: null,
    detailMode: { kind: "create" },
    tab: "rules",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

/** Split canvas editing an existing item on the Details tab. */
export const EditDetails: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

/** Split canvas editing a per-date item on the Rules tab. */
export const EditRules: Story = {
  args: {
    allItems: perDateItems,
    filteredItems: perDateItems.filter((item) => item.status === "ACTIVE"),
    activeItemId: perDateItem.id,
    detailMode: { kind: "edit", item: perDateItem },
    tab: "rules",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

/** Wide canvas at 1440px. The side pane stays capped while the main pane keeps
 *  a meaningful width. (No sidebar in the isolated story, so the main pane is
 *  wider here than in the real app.) */
export const WideEdit: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    const side = querySidePane(canvasElement);
    const main = queryMainPane(canvasElement);
    expect(side).not.toBeNull();
    expect(main).not.toBeNull();
    const sideWidth =
      side?.getBoundingClientRect().width ?? Number.POSITIVE_INFINITY;
    const mainWidth = main?.getBoundingClientRect().width ?? 0;
    expect(sideWidth).toBeLessThanOrEqual(DETAIL_MAX_WIDTH);
    expect(mainWidth).toBeGreaterThan(400);
  },
};

/** Ultrawide canvas at 1920px. The side pane stays capped while the main pane
 *  absorbs the extra horizontal space (main > side). */
export const UltraWideEdit: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "ultrawide" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    const side = querySidePane(canvasElement);
    const main = queryMainPane(canvasElement);
    expect(side).not.toBeNull();
    expect(main).not.toBeNull();
    const sideWidth =
      side?.getBoundingClientRect().width ?? Number.POSITIVE_INFINITY;
    const mainWidth = main?.getBoundingClientRect().width ?? 0;
    expect(sideWidth).toBeLessThanOrEqual(DETAIL_MAX_WIDTH);
    expect(mainWidth).toBeGreaterThan(sideWidth);
  },
};

/** Mobile (414px) list-only view. Exactly one pane —
 *  `WorkspaceMain[data-pane="main"]` — and no `WorkspaceSide`. */
export const MobileList: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: null,
    detailMode: { kind: "empty" },
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceMobileList(canvasElement);
  },
};

/** Mobile (414px) editor view. The editor becomes the primary content, so the
 *  single pane is `WorkspaceMain[data-pane="detail"]` — no `WorkspaceSide`. */
export const MobileDetail: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceMobileDetail(canvasElement);
    expectWorkspaceCloseButton(canvasElement);
  },
};

export const InvalidItem: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: null,
    detailMode: { kind: "not-found" },
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
    expect(canvasElement.textContent).toContain("not found");
  },
};

export const Archived: Story = {
  args: {
    isArchived: true,
    canCreate: false,
    canUpdate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

export const UnsavedChanges: Story = {
  args: {
    allItems: expandedItems,
    filteredItems: expandedActiveItems,
    activeItemId: vipItem.id,
    detailMode: { kind: "edit", item: vipItem },
    pendingDiscardOpen: true,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};
