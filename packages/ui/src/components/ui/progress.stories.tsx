import type { Meta, StoryObj } from "@storybook/react-vite";
import { Progress, ProgressLabel, ProgressValue } from "./progress";

const meta = {
  title: "UI/Primitives/Progress",
  component: Progress,
  args: {
    value: 70,
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Progress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithLabel: Story = {
  render: () => (
    <Progress value={70} className="w-72">
      <ProgressLabel>Check-in progress</ProgressLabel>
      <ProgressValue />
    </Progress>
  ),
};

export const Values: Story = {
  render: () => (
    <div className="w-72 space-y-6">
      <Progress value={30}>
        <ProgressLabel>Approvals</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={70}>
        <ProgressLabel>Badges issued</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Progress value={100}>
        <ProgressLabel>Doors open</ProgressLabel>
        <ProgressValue />
      </Progress>
    </div>
  ),
};
