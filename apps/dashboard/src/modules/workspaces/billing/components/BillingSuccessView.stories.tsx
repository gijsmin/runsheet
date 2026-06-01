import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { BillingSuccessView } from "@/modules/workspaces/billing/components/billing-success-view";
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
const scalePlan = createMockPlan({
  key: "SCALE",
  displayName: "Scale",
  monthlyPriceCents: 29_900,
  yearlyMonthlyPriceCents: 24_900,
});

const confirmedBilling = createMockWorkspaceBilling({
  planKey: "PRO",
  billingInterval: "MONTHLY",
  currentPeriodEnd: "2026-06-25T10:00:00.000Z",
});

const pendingBilling = createMockWorkspaceBilling({
  planKey: "FREE",
  pendingPlanKey: "SCALE",
  subscriptionStatus: "FREE",
});

const latestInvoice: InvoiceRecord = {
  id: "inv_demo",
  status: "PAID",
  amountDueCents: 1_900,
  currency: "eur",
  createdAt: "2026-04-01T10:00:00.000Z",
  hostedInvoiceUrl: "https://example.invalid/inv_demo",
  invoicePdfUrl: "https://example.invalid/inv_demo.pdf",
};

const meta = {
  title: "Dashboard/Billing/BillingSuccessView",
  component: BillingSuccessView,
  args: {
    workspaceSlug: workspace.slug,
    workspaceName: workspace.name,
    billing: confirmedBilling,
    currentPlan: proPlan,
    pendingDisplayPlan: proPlan,
    latestInvoice,
    status: "confirmed",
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
} satisfies Meta<typeof BillingSuccessView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirmed: Story = {};

export const Pending: Story = {
  args: {
    billing: pendingBilling,
    currentPlan: null,
    pendingDisplayPlan: scalePlan,
    latestInvoice: null,
    status: "pending",
  },
};

export const TimedOut: Story = {
  args: {
    billing: pendingBilling,
    currentPlan: null,
    pendingDisplayPlan: scalePlan,
    latestInvoice: null,
    status: "timeout",
  },
};
