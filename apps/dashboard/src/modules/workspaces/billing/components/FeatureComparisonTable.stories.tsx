import type { Meta, StoryObj } from "@storybook/react-vite";
import { FeatureComparisonTable } from "@/modules/workspaces/billing/components/feature-comparison-table";

const meta = {
  title: "Dashboard/Billing/FeatureComparisonTable",
  component: FeatureComparisonTable,
  decorators: [
    (Story) => (
      <div className="w-[min(80rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof FeatureComparisonTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
