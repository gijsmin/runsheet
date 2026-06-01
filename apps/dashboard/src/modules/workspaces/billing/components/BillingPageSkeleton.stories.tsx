import type { Meta, StoryObj } from "@storybook/react-vite";
import { BillingPageSkeleton } from "@/modules/workspaces/billing/components/billing-page-skeleton";

const meta = {
  title: "Dashboard/Billing/BillingPageSkeleton",
  component: BillingPageSkeleton,
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof BillingPageSkeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NarrowContainer: Story = {
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
};
