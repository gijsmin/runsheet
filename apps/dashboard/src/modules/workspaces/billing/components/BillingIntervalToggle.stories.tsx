import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BillingIntervalToggle } from "@/modules/workspaces/billing/components/billing-interval-toggle";

const meta = {
  title: "Dashboard/Billing/BillingIntervalToggle",
  component: BillingIntervalToggle,
  args: {
    value: "MONTHLY",
    onChange: fn(),
  },
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof BillingIntervalToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Monthly: Story = {};

export const Yearly: Story = {
  args: {
    value: "YEARLY",
  },
};

export const WithYearlySavingsBadge: Story = {
  args: {
    value: "MONTHLY",
    yearlySavingsPercent: 20,
  },
};
