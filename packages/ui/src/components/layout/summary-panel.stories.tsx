import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  SummaryDivider,
  SummaryPanel,
  SummaryRow,
  SummaryTotal,
} from "./summary-panel";

const meta = {
  title: "UI/Layout/SummaryPanel",
  component: SummaryPanel,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SummaryPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OrderTotal: Story = {
  render: (args) => (
    <SummaryPanel {...args}>
      <SummaryRow label="2× Festival wristband" value="$24.00" />
      <SummaryRow label="1× Parking pass" value="$15.00" />
      <SummaryRow label="Service fee" value="$3.00" muted />
      <SummaryDivider />
      <SummaryTotal label="Total" value="$42.00" />
    </SummaryPanel>
  ),
};

export const WithDiscount: Story = {
  render: (args) => (
    <SummaryPanel {...args}>
      <SummaryRow label="Subtotal" value="$120.00" />
      <SummaryRow label="Promo · EARLYBIRD" value="−$18.00" muted />
      <SummaryRow label="Tax" value="$10.20" muted />
      <SummaryDivider />
      <SummaryTotal label="Total due" value="$112.20" />
    </SummaryPanel>
  ),
};

export const CheckInReceipt: Story = {
  render: (args) => (
    <SummaryPanel {...args}>
      <SummaryRow label="Wristband" value="Issued" />
      <SummaryRow label="Crew lanyard" value="Issued" />
      <SummaryRow label="Parking pass" value="Not issued" muted />
      <SummaryDivider />
      <SummaryTotal label="Items issued" value="2 of 3" />
    </SummaryPanel>
  ),
};
