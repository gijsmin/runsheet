import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CancelingNotice } from "@/modules/workspaces/billing/components/canceling-notice";

const meta = {
  title: "Dashboard/Billing/CancelingNotice",
  component: CancelingNotice,
  args: {
    cancelAtDateLabel: "May 30, 2026",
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
} satisfies Meta<typeof CancelingNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithReactivateAction: Story = {
  args: {
    onReactivate: fn(),
  },
};

export const Reactivating: Story = {
  args: {
    onReactivate: fn(),
    reactivating: true,
    reactivateDisabled: true,
  },
};
