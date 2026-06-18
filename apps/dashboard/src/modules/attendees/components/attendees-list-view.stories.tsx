import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import type {
  AttendeeGroupCount,
  AttendeeListRow,
} from "@/modules/attendees/api/use-attendees-list";
import {
  AttendeesAccessLimited,
  AttendeesListView,
} from "@/modules/attendees/components/attendees-list-view";
import { ATTENDEE_STATUS_GROUP_ORDER } from "@/modules/attendees/lib/status-groups";

const GUESTLISTS = [
  {
    id: "gl-crew",
    name: "Stage Crew",
    slug: "stage-crew",
    color: "#5E6AD2",
    codePrefix: "CRW",
  },
  {
    id: "gl-press",
    name: "Press",
    slug: "press",
    color: "#EB5757",
    codePrefix: "PRS",
  },
  {
    id: "gl-vip",
    name: "Sponsors",
    slug: "sponsors",
    color: "#9B51E0",
    codePrefix: "VIP",
  },
] as const;

const NAMES = [
  "Lina Brandt",
  "Marcus Brandt",
  "Dr. Hannah Aelbrecht",
  "Sebastián Quiroga",
  "Kofi Asante",
  "Mei Lin Chen",
  "Inés Carvalho",
  "Yuki Tanaka",
];

const NOW = "2026-01-12T10:00:00.000Z";

const ITEM_TEMPLATES = [
  { id: "item-vip", name: "VIP credential", category: "ACCESS" as const },
  { id: "item-parking", name: "Parking", category: "LOGISTICS" as const },
  { id: "item-meal", name: "Meal", category: "VOUCHER" as const },
];

const makeAssignedItems = (
  index: number,
): AttendeeDetailRecord["assignedItems"] =>
  ITEM_TEMPLATES.slice(0, (index % ITEM_TEMPLATES.length) + 1).map(
    (item, itemIndex) => ({
      id: `assigned-${index}-${itemIndex}`,
      status: "APPROVED",
      createdAt: NOW,
      updatedAt: NOW,
      issuedAt: null,
      issueSource: null,
      issuedBy: null,
      createdBy: null,
      item: {
        ...item,
        description: null,
        color: itemIndex === 0 ? "#7257ff" : "#0ea5a4",
        icon: null,
        status: "ACTIVE",
      },
      eventDate:
        itemIndex === 0
          ? {
              id: "date-1",
              name: "Show day",
              startsAt: NOW,
              endsAt: "2026-01-12T23:00:00.000Z",
              isShowDay: true,
            }
          : null,
    }),
  );

/** Deterministic mock rows spread across the three rendered statuses. */
const makeRows = (count: number): AttendeeListRow[] =>
  Array.from({ length: count }, (_, index) => {
    const status =
      ATTENDEE_STATUS_GROUP_ORDER[index % ATTENDEE_STATUS_GROUP_ORDER.length] ??
      "PENDING";
    const guestlist = GUESTLISTS[index % GUESTLISTS.length] ?? GUESTLISTS[0];
    const name = NAMES[index % NAMES.length] ?? "Attendee";
    const displayNumber = 1000 + index;
    return {
      id: `att-${index}`,
      displayId: `${guestlist.codePrefix}-${displayNumber}`,
      displayNumber,
      name: `${name}`,
      email: `${name.toLowerCase().replaceAll(" ", ".")}@mainstage.co`,
      status,
      createdAt: new Date(Date.parse(NOW) - index * 3_600_000).toISOString(),
      guestlist: {
        id: guestlist.id,
        name: guestlist.name,
        color: guestlist.color,
        codePrefix: guestlist.codePrefix,
      },
      assignedItems: makeAssignedItems(index),
    } satisfies AttendeeListRow;
  });

/** Server facet counts for the three status sections. */
const makeGroupCounts = (
  rows: readonly AttendeeListRow[],
): AttendeeGroupCount[] =>
  ATTENDEE_STATUS_GROUP_ORDER.map((status) => ({
    status,
    count: rows.filter((row) => row.status === status).length,
  }));

const guestlistOptions = GUESTLISTS.map((guestlist) => ({
  id: guestlist.id,
  name: guestlist.name,
  slug: guestlist.slug,
}));

const baseRows = makeRows(1200);

const ALL_ATTENDEE_PERMISSIONS = [
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.delete",
  "attendee.restore",
  "attendee.approve",
  "attendee.decline",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
  "event.activity.view",
  "item.assign",
];

const meta = {
  title: "Dashboard/Attendees/AttendeesListView",
  component: AttendeesListView,
  args: {
    rows: baseRows,
    groupCounts: makeGroupCounts(baseRows),
    totalCount: baseRows.length,
    isInitialLoading: false,
    hasMore: false,
    error: null,
    search: { search: "", status: "all" },
    isFiltered: false,
    guestlistSlug: "all",
    guestlists: guestlistOptions,
    eventName: "ADE Showcase",
    selectedDisplayId: null,
    resultSetKey: "all",
    canCreate: true,
    detailPane: null,
    detailActive: false,
    onSearchChange: fn(),
    onSelectGuestlist: fn(),
    onResetFilters: fn(),
    onRefetch: fn(),
    onLoadMore: fn(),
    onCreate: fn(),
    onRowActivate: fn(),
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        {/* Flex column with a bounded height so the WorkspaceDetailLayout flex-1
            chain constrains the scroll container — matching the real event shell
            (h-svh flex root) and letting the virtualizer window. `min-w-0`
            mirrors the shell's `WorkspaceRoot`/`SidebarInset` width clamp so the
            mobile story is a faithful repro (the list must fit, not over-grant
            width). */}
        <div className="flex h-160 min-h-0 min-w-0 flex-col">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/events/ade-showcase/attendees/all",
      permissions: ALL_ATTENDEE_PERMISSIONS,
    },
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof AttendeesListView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** 1,200 attendees: virtualized + status-grouped (only visible rows mount). */
export const Virtualized: Story = {};

/** Active toolbar filter chips with a non-empty result set. */
export const ActiveFilters: Story = {
  args: {
    guestlistSlug: "stage-crew",
    search: { search: "", status: "PENDING" },
    isFiltered: true,
    rows: baseRows
      .filter(
        (row) => row.guestlist.id === "gl-crew" && row.status === "PENDING",
      )
      .slice(0, 14),
    groupCounts: [{ status: "PENDING", count: 14 }],
    totalCount: 124,
    resultSetKey: "crew-pending",
  },
};

/** Collapsed status group keeps the header accessible and preserves counts. */
export const CollapsedGroups: Story = {
  play: async ({ canvas }) => {
    const pendingToggle = await canvas.findByRole("button", {
      name: "Toggle Pending review group, 400 attendees",
    });
    await userEvent.click(pendingToggle);
    await expect(pendingToggle).toHaveAttribute("aria-expanded", "false");
  },
};

/** Initial load shows the skeleton state. */
export const Loading: Story = {
  args: {
    rows: [],
    groupCounts: [],
    totalCount: null,
    isInitialLoading: true,
  },
};

/** No attendees at all: the empty state with a create CTA. */
export const Empty: Story = {
  args: {
    rows: [],
    groupCounts: [],
    totalCount: 0,
  },
};

/** A search/filter with no matches: the filtered-empty state. */
export const FilteredEmpty: Story = {
  args: {
    rows: [],
    groupCounts: [],
    totalCount: 0,
    isFiltered: true,
    search: {
      search: "northwind sponsor 2025",
      status: "APPROVED",
    },
  },
};

/** Load failure: the inline error state with retry. */
export const LoadError: Story = {
  args: {
    rows: [],
    groupCounts: [],
    totalCount: null,
    error: new Error("network"),
  },
};

/** Viewer lacks `attendee.view`: the access-limited surface (not an empty list). */
export const AccessLimited: Story = {
  render: () => <AttendeesAccessLimited />,
};

/**
 * Archived event ⇒ read-only list: the container passes `canCreate: false`, so
 * the "New attendee" topbar action and empty-state CTA are gone while the list
 * still reads (spec 0029 §UI Notes).
 */
export const ArchivedReadOnly: Story = {
  args: {
    canCreate: false,
  },
};

/**
 * Narrow viewport (320px): the toolbar collapses the status + guestlist filters
 * into the mobile filter `Sheet` behind a "Filters" button (design
 * `mobile-filters.html`), so nothing overlaps the topbar. The master pane shows
 * the virtualized, status-grouped list.
 */
export const MobileNarrow: Story = {
  parameters: {
    viewport: { defaultViewport: "mobileSm" },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /filter/i }));
    const sheet = await screen.findByRole("dialog");
    await expect(sheet).toHaveAttribute("data-open");
    const withinSheet = within(sheet);
    await expect(
      await withinSheet.findByRole("heading", { name: "Filters" }),
    ).toBeInTheDocument();
    await expect(withinSheet.getByText("Status filter")).toBeInTheDocument();
    await expect(withinSheet.getByText("Guestlist")).toBeInTheDocument();
  },
};
