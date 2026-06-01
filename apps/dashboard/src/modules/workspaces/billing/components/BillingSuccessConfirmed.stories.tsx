import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { BillingSuccessConfirmed } from "@/modules/workspaces/billing/components/billing-success-confirmed";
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

const proBilling = createMockWorkspaceBilling({
  planKey: "PRO",
  billingInterval: "MONTHLY",
  currentPeriodEnd: "2026-06-25T10:00:00.000Z",
});

const scaleYearlyBilling = createMockWorkspaceBilling({
  planKey: "SCALE",
  billingInterval: "YEARLY",
  currentPeriodEnd: "2027-04-01T10:00:00.000Z",
});

const latestInvoice: InvoiceRecord = {
  id: "inv_demo",
  status: "PAID",
  amountDueCents: 9_900,
  currency: "eur",
  createdAt: "2026-04-01T10:00:00.000Z",
  hostedInvoiceUrl: "https://example.invalid/inv_demo",
  invoicePdfUrl: "https://example.invalid/inv_demo.pdf",
};

const meta = {
  title: "Dashboard/Billing/BillingSuccessConfirmed",
  component: BillingSuccessConfirmed,
  args: {
    workspaceSlug: workspace.slug,
    workspaceName: workspace.name,
    billing: proBilling,
    currentPlan: proPlan,
    latestInvoice,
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
} satisfies Meta<typeof BillingSuccessConfirmed>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ProMonthlyConfirmed: Story = {};

export const ScaleYearlyConfirmed: Story = {
  args: {
    billing: scaleYearlyBilling,
    currentPlan: scalePlan,
    latestInvoice: { ...latestInvoice, amountDueCents: 24_900 * 12 },
  },
};

export const WithoutInvoice: Story = {
  args: {
    latestInvoice: null,
  },
};

export const WithoutBillingEmail: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      planKey: "PRO",
      billingInterval: "MONTHLY",
      currentPeriodEnd: "2026-06-25T10:00:00.000Z",
      billingEmail: null,
    }),
  },
};
