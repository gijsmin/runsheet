import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PastDueBanner } from "@/modules/workspaces/billing/components/past-due-banner";

const meta = {
  title: "Dashboard/Billing/PastDueBanner",
  component: PastDueBanner,
  args: {
    nextRetryLabel: "May 30, 2026 at 10:00",
    onUpdatePaymentMethod: fn(),
    onOpenBillingPortal: fn(),
    updating: false,
    disabled: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof PastDueBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoRetryDate: Story = {
  args: {
    nextRetryLabel: null,
  },
};

export const Updating: Story = {
  args: {
    updating: true,
  },
};

export const ReadOnly: Story = {
  args: {
    disabled: true,
    helperId: "past-due-helper",
  },
  render: (args) => (
    <div className="space-y-2">
      <p id="past-due-helper" className="text-sm text-text-3">
        Billing is read-only for this role.
      </p>
      <PastDueBanner {...args} />
    </div>
  ),
};
