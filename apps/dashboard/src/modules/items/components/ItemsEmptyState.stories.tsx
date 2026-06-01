import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ItemsEmptyState } from "@/modules/items/components/items-empty-state";

const meta = {
  title: "Dashboard/Items/ItemsEmptyState",
  component: ItemsEmptyState,
  args: {
    hasItems: false,
    canCreate: true,
    onCreate: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ItemsEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const NoSearchResults: Story = {
  args: {
    hasItems: true,
  },
};

export const ReadOnly: Story = {
  args: {
    canCreate: false,
  },
};
