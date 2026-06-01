import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ChangePlanModal } from "@/modules/workspaces/billing/components/change-plan-modal";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockPlan,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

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

const proPlan = createMockPlan();

const scalePlan = createMockPlan({
  key: "SCALE",
  displayName: "Scale",
  monthlyPriceCents: 29_900,
  yearlyMonthlyPriceCents: 24_900,
  limits: {
    activeEvents: 25,
    attendeesPerEvent: 10_000,
    guestlistsPerEvent: 50,
    partnerOrdersPerEvent: 500,
    workspaceUsers: 100,
  },
});

const enterprisePlan = createMockPlan({
  key: "ENTERPRISE",
  displayName: "Enterprise",
  monthlyPriceCents: 0,
  yearlyMonthlyPriceCents: 0,
  limits: {
    activeEvents: null as unknown as number,
    attendeesPerEvent: null as unknown as number,
    guestlistsPerEvent: null as unknown as number,
    partnerOrdersPerEvent: null as unknown as number,
    workspaceUsers: null as unknown as number,
  },
});

const plans = [freePlan, proPlan, scalePlan, enterprisePlan];

const meta = {
  title: "Dashboard/Billing/ChangePlanModal",
  component: ChangePlanModal,
  args: {
    open: true,
    onOpenChange: fn(),
    workspaceId: ownerWorkspace.id,
    plans,
    currentPlan: proPlan,
    targetPlan: scalePlan,
    onTargetPlanChange: fn(),
    currentInterval: "MONTHLY",
    onSuccess: fn(),
  },
  parameters: {
    layout: "fullscreen",
    app: {
      route: STORYBOOK_ROUTE,
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof ChangePlanModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const UpgradeFromProToScale: Story = {};

export const FreeUpgradeToPro: Story = {
  args: {
    currentPlan: freePlan,
    targetPlan: proPlan,
    currentInterval: null,
  },
};

export const DowngradeToFree: Story = {
  args: {
    currentPlan: proPlan,
    targetPlan: freePlan,
  },
};

export const NoTargetSelected: Story = {
  args: {
    targetPlan: null,
  },
};

export const YearlyInterval: Story = {
  args: {
    currentInterval: "YEARLY",
    initialInterval: "YEARLY",
  },
};
