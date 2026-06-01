import type { Meta, StoryObj } from "@storybook/react-vite";
import { EnterprisePlanCard } from "@/modules/workspaces/billing/components/enterprise-plan-card";

const meta = {
  title: "Dashboard/Billing/EnterprisePlanCard",
  component: EnterprisePlanCard,
  args: {
    contactHref: "mailto:sales@runsheet.example",
    isCurrent: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EnterprisePlanCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CurrentPlan: Story = {
  args: {
    isCurrent: true,
  },
};

export const NarrowContainer: Story = {
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
};
