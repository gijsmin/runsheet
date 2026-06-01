import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ItemMoreActionsMenu } from "@/modules/items/components/item-more-actions-menu";

const meta = {
  title: "Dashboard/Items/ItemMoreActionsMenu",
  component: ItemMoreActionsMenu,
  args: {
    itemName: "VIP Wristband",
    status: "ACTIVE",
    canArchive: true,
    canRestore: true,
    onArchive: fn(),
    onRestore: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex w-[min(48rem,calc(100vw-2rem))] items-center justify-end overflow-hidden rounded-xl border border-border-2 bg-surface px-5 py-4">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof ItemMoreActionsMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Archived: Story = {
  args: { status: "ARCHIVED" },
};

export const Disabled: Story = {
  args: {
    canArchive: false,
    canRestore: false,
  },
};
