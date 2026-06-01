import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CurrentPlanCard } from "@/modules/workspaces/billing/components/current-plan-card";
import {
  createMockPlan,
  createMockWorkspaceBilling,
} from "@/storybook/mocks/factories";

const proPlan = createMockPlan();
const freePlan = createMockPlan({
  key: "FREE",
  displayName: "Free",
  monthlyPriceCents: 0,
  yearlyMonthlyPriceCents: 0,
  limits: {
    activeEvents: 1,
    attendeesPerEvent: 100,
    guestlistsPerEvent: 2,
    partnerOrdersPerEvent: 0,
    workspaceUsers: 3,
  },
});

const meta = {
  title: "Dashboard/Billing/CurrentPlanCard",
  component: CurrentPlanCard,
  args: {
    billing: createMockWorkspaceBilling(),
    currentPlan: proPlan,
    pendingPlanLabel: null,
    onChangePlanClick: fn(),
    onManageBillingClick: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(62rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof CurrentPlanCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PaidPlan: Story = {};

export const FreePlan: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      planKey: "FREE",
      billingInterval: null,
      subscriptionStatus: "FREE",
      currentPeriodEnd: null,
      billingEmail: null,
      defaultPaymentMethod: null,
    }),
    currentPlan: freePlan,
  },
};

export const PastDue: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      subscriptionStatus: "PAST_DUE",
      nextPaymentAttemptAt: "2026-05-30T10:00:00.000Z",
    }),
  },
};

export const Canceling: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      cancelAtPeriodEnd: true,
    }),
  },
};

export const Trialing: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      subscriptionStatus: "TRIALING",
      currentPeriodEnd: "2026-06-25T10:00:00.000Z",
    }),
  },
};

export const MissingPaymentMethod: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      billingEmail: null,
      defaultPaymentMethod: null,
    }),
  },
};

export const LongBillingDetails: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      billingEmail:
        "accounts-payable-northstar-international-events-division@example-long-domain.invalid",
      defaultPaymentMethod: {
        brand: "american_express",
        last4: "1005",
        expMonth: 1,
        expYear: 2031,
      },
    }),
  },
};

export const PendingDowngrade: Story = {
  args: {
    billing: createMockWorkspaceBilling({
      pendingPlanKey: "FREE",
      pendingInterval: null,
      pendingEffectiveAt: "2026-06-25T10:00:00.000Z",
    }),
    pendingPlanLabel: "Free",
  },
};

export const DisabledActions: Story = {
  args: {
    changePlanDisabled: true,
    manageBillingDisabled: true,
    helperId: "billing-read-only-helper",
  },
  render: (args) => (
    <div className="space-y-2">
      <p id="billing-read-only-helper" className="text-sm text-text-3">
        Billing is read-only for this role.
      </p>
      <CurrentPlanCard {...args} />
    </div>
  ),
};

export const ManagingBilling: Story = {
  args: {
    managingBilling: true,
  },
};
