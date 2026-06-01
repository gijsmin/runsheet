import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PortalRetryAlert } from "@/modules/workspaces/billing/components/portal-retry-alert";

const meta = {
  title: "Dashboard/Billing/PortalRetryAlert",
  component: PortalRetryAlert,
  args: {
    onRetry: fn(),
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
} satisfies Meta<typeof PortalRetryAlert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Retrying: Story = {
  args: {
    retrying: true,
  },
};
