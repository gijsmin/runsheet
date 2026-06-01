import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BillingSettingsView } from "@/modules/workspaces/billing/components/billing-settings-view";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockPlan,
  createMockWorkspace,
  createMockWorkspaceBilling,
  createMockWorkspaceBillingUsage,
} from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const freePlan = createMockPlan({
  key: "FREE",
  monthlyPriceCents: 0,
  yearlyMonthlyPriceCents: 0,
});
const proPlan = createMockPlan({ key: "PRO" });
const scalePlan = createMockPlan({
  key: "SCALE",
  displayName: "Scale",
  monthlyPriceCents: 29_900,
  yearlyMonthlyPriceCents: 24_900,
});

const allPlans = [freePlan, proPlan, scalePlan];

const proBilling = createMockWorkspaceBilling({
  planKey: "PRO",
  billingInterval: "MONTHLY",
  subscriptionStatus: "ACTIVE",
  cancelAtPeriodEnd: false,
});

const freeUsage = createMockWorkspaceBillingUsage();

const baseArgs = {
  workspaceId: workspace.id,
  workspaceSlug: workspace.slug,
  billing: proBilling,
  usage: freeUsage,
  plans: allPlans,
  currentPlan: proPlan,
  pendingPlanLabel: null,
  usageRows: [],
  banners: [],
  cancelAtDateLabel: null,
  nextRetryLabel: null,
  readOnly: false,
  canSeeInvoices: true,
  helperId: "billing-helper",
  invoices: [],
  invoicesFetching: false,
  invoicesHasNextPage: false,
  invoicesError: null,
  onInvoicesLoadMore: fn(),
  onInvoicesRetry: fn(),
  changePlanTarget: null,
  onChangePlanTargetChange: fn(),
  changePlanTargetEntry: null,
  changePlanDisabled: false,
  manageBillingDisabled: false,
  reactivateDisabled: false,
  freeLimitsUpgradeDisabled: false,
  overLimitUpgradeDisabled: false,
  overLimitContactHref: undefined,
  portalRetryVisible: false,
  portalFetching: false,
  reactivateFetching: false,
  onManageBilling: fn(),
  onReactivate: fn(),
  onPrimaryChangePlan: fn(),
  onFreeLimitsUpgrade: fn(),
  onOverLimitUpgrade: fn(),
  onChangePlanSuccess: fn(),
};

const meta = {
  title: "Dashboard/Billing/BillingSettingsView",
  component: BillingSettingsView,
  args: baseArgs,
  parameters: {
    layout: "padded",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof BillingSettingsView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ProActive: Story = {};

export const FreePlan: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      planKey: "FREE",
      subscriptionStatus: "FREE",
    }),
    currentPlan: freePlan,
  },
};

export const PastDue: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      planKey: "PRO",
      subscriptionStatus: "PAST_DUE",
      nextPaymentAttemptAt: "2026-06-01T00:00:00.000Z",
    }),
    banners: ["past_due"],
    nextRetryLabel: "Jun 1, 2026",
  },
};

export const Canceling: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      planKey: "PRO",
      subscriptionStatus: "ACTIVE",
      cancelAtPeriodEnd: true,
      currentPeriodEnd: "2026-06-25T00:00:00.000Z",
    }),
    banners: ["canceling"],
    cancelAtDateLabel: "Jun 25, 2026",
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    canSeeInvoices: false,
    changePlanDisabled: true,
    manageBillingDisabled: true,
    reactivateDisabled: true,
    freeLimitsUpgradeDisabled: true,
    overLimitUpgradeDisabled: true,
  },
};
