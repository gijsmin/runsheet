import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PlanCard } from "@/modules/workspaces/billing/components/plan-card";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";
import { planCardCtaState } from "@/modules/workspaces/billing/lib/plan-card-cta-state";
import { createMockPlan } from "@/storybook/mocks/factories";

const CHANGE_PLAN_PERMISSIONS = ["workspace.billing.change_plan"];
const READONLY_PERMISSIONS = ["workspace.billing.view"];

const freePlan = createMockPlan({
  key: "FREE",
  displayName: "Free",
  monthlyPriceCents: 0,
  yearlyMonthlyPriceCents: 0,
  limits: {
    activeEvents: 1,
    attendeesPerEvent: 100,
    guestlistsPerEvent: 2,
    partnerOrdersPerEvent: 3,
    workspaceUsers: 1,
  },
});

const proPlan = createMockPlan();

const scalePlan = createMockPlan({
  key: "SCALE",
  displayName: "Scale",
  monthlyPriceCents: 19_900,
  yearlyMonthlyPriceCents: 15_900,
  limits: {
    activeEvents: null,
    attendeesPerEvent: 5_000,
    guestlistsPerEvent: null,
    partnerOrdersPerEvent: 500,
    workspaceUsers: null,
  },
});

const ctaFor = (
  card: PlanKey,
  current: PlanKey,
  permissions: readonly string[] = CHANGE_PLAN_PERMISSIONS,
) => planCardCtaState({ card, current, permissions });

const meta = {
  title: "Dashboard/Billing/PlanCard",
  component: PlanCard,
  args: {
    plan: proPlan,
    interval: "MONTHLY",
    cta: ctaFor("PRO", "FREE"),
    onCtaClick: fn(),
    highlight: true,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof PlanCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Monthly: Story = {};

export const Yearly: Story = {
  args: {
    plan: scalePlan,
    interval: "YEARLY",
    cta: ctaFor("SCALE", "PRO"),
    highlight: false,
  },
};

export const CurrentPlan: Story = {
  args: {
    cta: ctaFor("PRO", "PRO"),
    highlight: false,
  },
};

export const Popular: Story = {
  args: {
    highlight: true,
  },
};

export const DisabledReadonly: Story = {
  args: {
    plan: scalePlan,
    cta: ctaFor("SCALE", "FREE", READONLY_PERMISSIONS),
    highlight: false,
  },
};

export const FreeCurrentPlan: Story = {
  args: {
    plan: freePlan,
    cta: ctaFor("FREE", "FREE"),
    highlight: false,
  },
};
