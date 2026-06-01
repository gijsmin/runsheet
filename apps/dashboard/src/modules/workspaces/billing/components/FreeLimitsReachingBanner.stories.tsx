import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { FreeLimitsReachingBanner } from "@/modules/workspaces/billing/components/free-limits-reaching-banner";

const meta = {
  title: "Dashboard/Billing/FreeLimitsReachingBanner",
  component: FreeLimitsReachingBanner,
  args: {
    onUpgradeClick: fn(),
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
} satisfies Meta<typeof FreeLimitsReachingBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
    helperId: "free-limits-helper",
  },
  render: (args) => (
    <div className="space-y-2">
      <p id="free-limits-helper" className="text-sm text-text-3">
        Billing is read-only for this role.
      </p>
      <FreeLimitsReachingBanner {...args} />
    </div>
  ),
};
