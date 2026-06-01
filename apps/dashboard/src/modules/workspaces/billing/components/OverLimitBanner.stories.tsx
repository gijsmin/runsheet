import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { OverLimitBanner } from "@/modules/workspaces/billing/components/over-limit-banner";

const meta = {
  title: "Dashboard/Billing/OverLimitBanner",
  component: OverLimitBanner,
  args: {
    currentPlanKey: "PRO",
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
} satisfies Meta<typeof OverLimitBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ProPlan: Story = {};

export const ScalePlanContactFlow: Story = {
  args: {
    currentPlanKey: "SCALE",
    contactHref: "mailto:sales@runsheet.example",
  },
};

export const EnterprisePlan: Story = {
  args: {
    currentPlanKey: "ENTERPRISE",
    contactHref: "mailto:success@runsheet.example",
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    helperId: "over-limit-helper",
  },
  render: (args) => (
    <div className="space-y-2">
      <p id="over-limit-helper" className="text-sm text-text-3">
        Billing is read-only for this role.
      </p>
      <OverLimitBanner {...args} />
    </div>
  ),
};
