import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BillingSuccessPending } from "@/modules/workspaces/billing/components/billing-success-pending";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockPlan,
  createMockWorkspace,
  createMockWorkspaceBilling,
} from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const proPlan = createMockPlan();

const pendingScaleBilling = createMockWorkspaceBilling({
  planKey: "PRO",
  billingInterval: "MONTHLY",
  pendingPlanKey: "SCALE",
  pendingInterval: "MONTHLY",
  pendingEffectiveAt: "2026-06-25T10:00:00.000Z",
});

const meta = {
  title: "Dashboard/Billing/BillingSuccessPending",
  component: BillingSuccessPending,
  args: {
    workspaceSlug: workspace.slug,
    workspaceName: workspace.name,
    billing: pendingScaleBilling,
    displayPlan: proPlan,
    timedOut: false,
    onRefresh: fn(),
    onGoToBillingSettings: fn(),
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
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof BillingSuccessPending>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WaitingForWebhook: Story = {};

export const TimedOutRefresh: Story = {
  args: {
    timedOut: true,
  },
};

export const WithoutDisplayPlan: Story = {
  args: {
    displayPlan: null,
  },
};
