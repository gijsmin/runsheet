import type { Meta, StoryObj } from "@storybook/react-vite";
import { DowngradeWarning } from "@/modules/workspaces/billing/components/downgrade-warning";

const meta = {
  title: "Dashboard/Billing/DowngradeWarning",
  component: DowngradeWarning,
  args: {
    targetPlanName: "Free",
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
} satisfies Meta<typeof DowngradeWarning>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithViolations: Story = {
  args: {
    violations: [
      { resource: "active_events", current: 3, targetLimit: 1 },
      { resource: "workspace_users", current: 8, targetLimit: 3 },
    ],
  },
};

export const Compact: Story = {
  args: {
    compact: true,
    violations: [{ resource: "active_events", current: 3, targetLimit: 1 }],
  },
};

export const Fetching: Story = {
  args: {
    fetching: true,
  },
};
