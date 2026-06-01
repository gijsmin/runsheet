import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BillingSuccessSurface } from "@/modules/workspaces/billing/components/billing-success-surface";

const baseRows = [
  { label: "Plan", value: "Scale" },
  { label: "Billing interval", value: "Monthly" },
  { label: "Amount paid", value: "€299.00 excl. VAT" },
  { label: "Current period ends", value: "Jun 25, 2026" },
  { label: "Workspace", value: "Northstar Events" },
];

const mobileRows = [
  { label: "Plan", value: "Scale" },
  { label: "Billing", value: "Monthly · €299/mo" },
  { label: "Period ends", value: "Jun 25, 2026" },
];

const meta = {
  title: "Dashboard/Billing/BillingSuccessSurface",
  component: BillingSuccessSurface,
  args: {
    tone: "success",
    title: "Your plan is upgraded",
    body: "Welcome to Scale. Your new limits are active immediately.",
    desktopRows: baseRows,
    mobileRows,
    primaryAction: {
      label: "Continue to workspace",
      onClick: fn(),
      showArrow: true,
    },
    secondaryAction: {
      label: "Go to billing settings",
      onClick: fn(),
    },
    footer: "Payments are processed securely by Stripe.",
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-svh w-full bg-background">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof BillingSuccessSurface>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SuccessTone: Story = {};

export const PendingTone: Story = {
  args: {
    tone: "pending",
    title: "Waiting for confirmation",
    body: "We're confirming your payment with Stripe. This usually takes a few seconds.",
    ariaLive: "polite",
  },
};

export const MinimalRows: Story = {
  args: {
    desktopRows: [{ label: "Plan", value: "Pro" }],
    mobileRows: [{ label: "Plan", value: "Pro" }],
  },
};
