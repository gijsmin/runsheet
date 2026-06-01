import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusBadge, type StatusBadgeTone } from "./status-badge";

const tones: StatusBadgeTone[] = [
  "neutral",
  "success",
  "warning",
  "danger",
  "info",
  "purple",
];

const meta = {
  title: "UI/Data Display/StatusBadge",
  component: StatusBadge,
  args: {
    label: "Active",
    tone: "success",
    dot: true,
    variant: "soft",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof StatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SoftTones: Story = {
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {tones.map((tone) => (
        <StatusBadge {...args} key={tone} label={tone} tone={tone} />
      ))}
    </div>
  ),
};

export const OutlineTones: Story = {
  args: {
    variant: "outline",
  },
  render: (args) => (
    <div className="flex flex-wrap gap-2">
      {tones.map((tone) => (
        <StatusBadge {...args} key={tone} label={tone} tone={tone} />
      ))}
    </div>
  ),
};

export const WithoutDot: Story = {
  args: {
    dot: false,
    label: "Current plan",
    tone: "info",
  },
};

export const LongLabel: Story = {
  args: {
    label: "Cancellation scheduled for the next billing period",
    tone: "warning",
  },
  decorators: [
    (Story) => (
      <div className="max-w-64">
        <Story />
      </div>
    ),
  ],
};
