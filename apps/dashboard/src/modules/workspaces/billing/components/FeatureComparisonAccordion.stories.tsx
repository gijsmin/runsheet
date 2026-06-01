import type { Meta, StoryObj } from "@storybook/react-vite";
import { FeatureComparisonAccordion } from "@/modules/workspaces/billing/components/feature-comparison-accordion";

const meta = {
  title: "Dashboard/Billing/FeatureComparisonAccordion",
  component: FeatureComparisonAccordion,
  decorators: [
    (Story) => (
      <div className="w-[min(40rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof FeatureComparisonAccordion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
