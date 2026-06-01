import type { Meta, StoryObj } from "@storybook/react-vite";
import { BillingStatusBadge } from "@/modules/workspaces/billing/components/billing-status-badge";

const meta = {
  title: "Dashboard/Billing/BillingStatusBadge",
  component: BillingStatusBadge,
  args: {
    status: "ACTIVE",
  },
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof BillingStatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Free: Story = {
  args: {
    status: "FREE",
  },
};

export const Trialing: Story = {
  args: {
    status: "TRIALING",
  },
};

export const PastDue: Story = {
  args: {
    status: "PAST_DUE",
  },
};

export const Canceled: Story = {
  args: {
    status: "CANCELED",
  },
};

export const CancelingAtPeriodEnd: Story = {
  args: {
    status: "ACTIVE",
    cancelAtPeriodEnd: true,
    cancelAtDateLabel: "May 30, 2026",
  },
};
