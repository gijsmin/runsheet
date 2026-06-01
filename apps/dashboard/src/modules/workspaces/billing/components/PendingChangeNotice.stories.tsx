import type { Meta, StoryObj } from "@storybook/react-vite";
import { PendingChangeNotice } from "@/modules/workspaces/billing/components/pending-change-notice";

const meta = {
  title: "Dashboard/Billing/PendingChangeNotice",
  component: PendingChangeNotice,
  args: {
    planLabel: "Free",
    effectiveAtLabel: "June 25, 2026",
  },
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
} satisfies Meta<typeof PendingChangeNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const UpgradeToScale: Story = {
  args: {
    planLabel: "Scale",
    effectiveAtLabel: "July 1, 2026",
  },
};
