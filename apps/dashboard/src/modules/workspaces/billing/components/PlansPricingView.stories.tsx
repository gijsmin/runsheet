import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PlansPricingView } from "@/modules/workspaces/billing/components/plans-pricing-view";
import {
  STORYBOOK_ROUTE,
  STORYBOOK_WORKSPACE_PERMISSIONS,
} from "@/storybook/mocks/data";
import {
  createMockPlan,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  permissions: [...STORYBOOK_WORKSPACE_PERMISSIONS],
});

const freePlan = createMockPlan({
  key: "FREE",
  monthlyPriceCents: 0,
  yearlyMonthlyPriceCents: 0,
});
const proPlan = createMockPlan({
  key: "PRO",
  monthlyPriceCents: 1900,
  yearlyMonthlyPriceCents: 1500,
});
const scalePlan = createMockPlan({
  key: "SCALE",
  monthlyPriceCents: 4900,
  yearlyMonthlyPriceCents: 3900,
});

const allPlans = [freePlan, proPlan, scalePlan];

const meta = {
  title: "Dashboard/Billing/PlansPricingView",
  component: PlansPricingView,
  args: {
    workspace,
    plans: allPlans,
    planList: allPlans,
    currentPlan: "FREE",
    currentPlanEntry: freePlan,
    targetPlanEntry: null,
    modalTarget: null,
    onModalTargetChange: fn(),
    interval: "YEARLY",
    onIntervalChange: fn(),
    currentInterval: null,
    proSavings: 21,
    onChangePlanSuccess: fn(),
  },
  parameters: {
    layout: "padded",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof PlansPricingView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FreeWorkspace: Story = {};

export const ProYearly: Story = {
  args: {
    currentPlan: "PRO",
    currentPlanEntry: proPlan,
    currentInterval: "YEARLY",
  },
};

export const MonthlyToggle: Story = {
  args: {
    interval: "MONTHLY",
  },
};

export const Enterprise: Story = {
  args: {
    currentPlan: "ENTERPRISE",
    currentPlanEntry: null,
    currentInterval: "YEARLY",
  },
};
