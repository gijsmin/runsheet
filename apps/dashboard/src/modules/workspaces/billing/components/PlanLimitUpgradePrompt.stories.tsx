import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlanLimitUpgradePrompt } from "@/modules/workspaces/billing/components/plan-limit-upgrade-prompt";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";

const meta = {
  title: "Dashboard/Billing/PlanLimitUpgradePrompt",
  component: PlanLimitUpgradePrompt,
  args: {
    workspaceSlug: "runsheet",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {
      route: STORYBOOK_ROUTE,
    },
  },
} satisfies Meta<typeof PlanLimitUpgradePrompt>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithInfo: Story = {
  args: {
    info: {
      resource: "active_events",
      current: 2,
      limit: 1,
      violations: [{ resource: "active_events", current: 2, limit: 1 }],
    },
  },
};

export const WorkspaceUsersInfo: Story = {
  args: {
    info: {
      resource: "workspace_users",
      current: 6,
      limit: 3,
      violations: [{ resource: "workspace_users", current: 6, limit: 3 }],
    },
  },
};
