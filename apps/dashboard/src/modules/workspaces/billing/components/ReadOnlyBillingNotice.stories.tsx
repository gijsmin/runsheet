import type { Meta, StoryObj } from "@storybook/react-vite";
import { ReadOnlyBillingNotice } from "@/modules/workspaces/billing/components/read-only-billing-notice";

const meta = {
  title: "Dashboard/Billing/ReadOnlyBillingNotice",
  component: ReadOnlyBillingNotice,
  args: {
    helperId: "billing-readonly-helper",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof ReadOnlyBillingNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
