import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { GuestlistListPanel } from "@/modules/guestlists/components/guestlist-list-panel";
import { createMockGuestlist } from "@/storybook/mocks/factories";

const guestlists = [
  createMockGuestlist(),
  createMockGuestlist({
    id: "guestlist_press",
    name: "Press",
    slug: "press",
    codePrefix: "PRS",
    sortOrder: 1,
    customFields: [],
  }),
  createMockGuestlist({
    id: "guestlist_archived",
    name: "Archived Sponsors",
    slug: "archived-sponsors",
    codePrefix: "ARC",
    status: "ARCHIVED",
    sortOrder: 2,
  }),
];

const meta = {
  title: "Dashboard/Guestlists/GuestlistListPanel",
  component: GuestlistListPanel,
  args: {
    guestlists,
    filteredGuestlists: guestlists,
    activeGuestlistId: guestlists[0]?.id ?? null,
    search: "",
    filter: "all",
    activeCount: 2,
    archivedCount: 1,
    isArchivedEvent: false,
    viewOnly: false,
    canCreate: true,
    canArchive: true,
    canRestore: true,
    canReorder: true,
    limitReached: false,
    fetching: false,
    hasError: false,
    onSearchChange: fn(),
    onFilterChange: fn(),
    onSelect: fn(),
    onCreate: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onReorder: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex h-[80vh] w-[min(48rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-canvas">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof GuestlistListPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DefaultList: Story = {};

export const ActiveOnly: Story = {
  args: {
    filter: "active",
    filteredGuestlists: guestlists.filter(
      (guestlist) => guestlist.status === "ACTIVE",
    ),
  },
};

export const Empty: Story = {
  args: {
    guestlists: [],
    filteredGuestlists: [],
    activeGuestlistId: null,
    activeCount: 0,
    archivedCount: 0,
  },
};

export const NoSearchResults: Story = {
  args: {
    filteredGuestlists: [],
    search: "sponsors",
  },
};

export const LimitReachedReadonly: Story = {
  args: {
    canCreate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
    limitReached: true,
  },
};
