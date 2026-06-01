import { DndContext } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemListRow } from "@/modules/items/components/item-list-row";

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

const activeItem = createItem();

const archivedItem = createItem({
  id: "item_archived",
  name: "Archived Meal Voucher",
  status: "ARCHIVED",
  color: "#64748B",
  icon: "ticket",
});

const meta = {
  title: "Dashboard/Items/ItemListRow",
  component: ItemListRow,
  args: {
    item: activeItem,
    selected: false,
    metadataLine: "Access · Attendees · Unlimited",
    canArchive: true,
    canRestore: true,
    canReorder: true,
    onSelect: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onMoveUp: fn(),
    onMoveDown: fn(),
  },
  decorators: [
    (Story, { args }) => {
      const item = args.item as ItemRecord;
      return (
        <DndContext>
          <SortableContext items={[item.id]}>
            <div className="w-[min(42rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface">
              <Story />
            </div>
          </SortableContext>
        </DndContext>
      );
    },
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ItemListRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Selected: Story = {
  args: {
    selected: true,
  },
};

export const Archived: Story = {
  args: {
    item: archivedItem,
    metadataLine: "Voucher · Orders · 0 total",
  },
};

export const ActionsDisabled: Story = {
  args: {
    canArchive: false,
    canRestore: false,
    canReorder: false,
  },
};

export const LongName: Story = {
  args: {
    item: createItem({
      id: "item_long",
      name: "Artist Guest All-Access Credential With After-Hours Catering and Production Desk Pickup",
      quantityLimitMode: "TOTAL",
      quantityLimit: 0,
    }),
    metadataLine: "Access · Attendees and orders · 0 total",
  },
};
