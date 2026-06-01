import type { Meta, StoryObj } from "@storybook/react-vite";
import { ItemsSkeletonState } from "@/modules/items/components/items-skeleton-state";

const meta = {
  title: "Dashboard/Items/ItemsSkeletonState",
  component: ItemsSkeletonState,
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ItemsSkeletonState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
