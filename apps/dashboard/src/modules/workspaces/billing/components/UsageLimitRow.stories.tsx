import type { Meta, StoryObj } from "@storybook/react-vite";
import { UsageLimitRow } from "@/modules/workspaces/billing/components/usage-limit-row";

const meta = {
  title: "Dashboard/Billing/UsageLimitRow",
  component: UsageLimitRow,
  args: {
    labelKey: "billing.limits.activeEvents",
    used: 1,
    limit: 5,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border-1 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof UsageLimitRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NearLimit: Story = {
  args: {
    labelKey: "billing.limits.workspaceUsers",
    used: 9,
    limit: 10,
  },
};

export const LimitReached: Story = {
  args: {
    labelKey: "billing.limits.guestlistsPerEvent",
    used: 3,
    limit: 3,
  },
};

export const OverLimit: Story = {
  args: {
    labelKey: "billing.limits.activeEvents",
    used: 4,
    limit: 1,
  },
};

export const Unlimited: Story = {
  args: {
    labelKey: "billing.limits.attendeesPerEvent",
    used: 12_000,
    limit: null,
  },
};

export const WithSubLabel: Story = {
  args: {
    labelKey: "billing.limits.guestlistsPerEvent",
    used: 2,
    limit: 5,
    subLabel: "Spring Gala 2026",
  },
};
