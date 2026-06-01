import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemActionBar } from "@/modules/items/components/item-action-bar";
import type { ItemDetailMode } from "@/modules/items/components/types";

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
  targetGuestlists: [],
  dateLimits: [],
  createdAt: "2026-05-01T10:00:00.000Z",
  updatedAt: "2026-05-01T10:00:00.000Z",
  ...overrides,
});

const editMode = (item: ItemRecord): ItemDetailMode => ({ kind: "edit", item });
const createMode: ItemDetailMode = { kind: "create" };

const meta = {
  title: "Dashboard/Items/ItemActionBar",
  component: ItemActionBar,
  args: {
    mode: editMode(createItem()),
    isDirty: false,
    isSubmitting: false,
    canSave: false,
    onCancel: fn(),
  },
  decorators: [
    (Story) => (
      <form
        onSubmit={(event) => event.preventDefault()}
        className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface"
      >
        <Story />
      </form>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof ItemActionBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const UnsavedChanges: Story = {
  args: {
    isDirty: true,
    canSave: true,
  },
};

export const CreateMode: Story = {
  args: {
    mode: createMode,
    isDirty: true,
    canSave: true,
  },
};

export const MobileSticky: Story = {
  args: {
    mode: createMode,
    isDirty: true,
    canSave: true,
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};
