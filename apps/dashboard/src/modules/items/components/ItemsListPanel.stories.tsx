import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemsListPanel } from "@/modules/items/components/items-list-panel";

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
    {
      id: "guestlist_vip",
      name: "VIP Guests",
      status: "ACTIVE",
    },
  ],
  dateLimits: [],
  createdAt: "2026-05-01T10:00:00.000Z",
  updatedAt: "2026-05-01T10:00:00.000Z",
  ...overrides,
});

const items = [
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
    id: "item_archived",
    name: "Archived Parking Pass",
    category: "LOGISTICS",
    status: "ARCHIVED",
    quantityLimitMode: "TOTAL",
    quantityLimit: 0,
    color: "#64748B",
    icon: "car",
    sortOrder: 2,
  }),
];

const meta = {
  title: "Dashboard/Items/ItemsListPanel",
  component: ItemsListPanel,
  args: {
    items,
    filteredItems: items,
    activeItemId: items[0]?.id ?? null,
    search: "",
    filter: "all",
    canCreate: true,
    canArchive: true,
    canRestore: true,
    canReorder: true,
    isArchivedEvent: false,
    viewOnly: false,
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
      <div className="flex min-h-[32rem] w-[min(48rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ItemsListPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DefaultList: Story = {};

export const ActiveOnly: Story = {
  args: {
    filter: "active",
    filteredItems: items.filter((item) => item.status === "ACTIVE"),
  },
};

export const Empty: Story = {
  args: {
    items: [],
    filteredItems: [],
    activeItemId: null,
  },
};

export const NoSearchResults: Story = {
  args: {
    filteredItems: [],
    search: "parking",
  },
};

export const ReadOnlyActions: Story = {
  args: {
    canCreate: false,
    canArchive: false,
    canRestore: false,
    canReorder: false,
  },
};
