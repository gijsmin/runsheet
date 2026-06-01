import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ChangePlanModalBody } from "@/modules/workspaces/billing/components/change-plan-modal-content";
import { createMockPlan } from "@/storybook/mocks/factories";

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
  title: "Dashboard/Billing/ChangePlanModalContent",
  component: ChangePlanModalBody,
  args: {
    plans,
    currentPlan: proPlan,
    targetPlan: scalePlan,
    interval: "MONTHLY",
    setInterval: fn(),
    onTargetPlanChange: fn(),
    targetConfig: {
      path: "PRO_TO_SCALE",
      mutation: "changePlan",
      direction: "upgrade",
      ctaKey: "billing.actions.confirmUpgrade",
      headerKey: "billing.modal.title.upgrade",
      showIntervalToggle: true,
      showDowngradeWarning: false,
    },
    showDowngradeWarning: false,
    downgradeViolations: [],
    downgradeOverrunFetching: false,
    errorKey: null,
    yearlySavingsPercent: 17,
    compact: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))] p-5">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof ChangePlanModalBody>;

export default meta;

type Story = StoryObj<typeof meta>;

export const UpgradePath: Story = {};

export const DowngradePathWithViolations: Story = {
  args: {
    currentPlan: proPlan,
    targetPlan: freePlan,
    targetConfig: {
      path: "PAID_TO_FREE",
      mutation: "cancel",
      direction: "downgrade",
      ctaKey: "billing.actions.scheduleDowngrade",
      headerKey: "billing.modal.title.downgrade",
      showIntervalToggle: false,
      showDowngradeWarning: true,
    },
    showDowngradeWarning: true,
    downgradeViolations: [
      { resource: "active_events", current: 3, targetLimit: 1 },
      { resource: "workspace_users", current: 8, targetLimit: 3 },
    ],
  },
};

export const Compact: Story = {
  args: {
    compact: true,
  },
};

export const WithError: Story = {
  args: {
    errorKey: "billing.errors.UNKNOWN",
  },
};
