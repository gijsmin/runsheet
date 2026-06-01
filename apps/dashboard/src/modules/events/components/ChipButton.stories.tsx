import type { Meta, StoryObj } from "@storybook/react-vite";
import { CopyIcon } from "lucide-react";
import { fn } from "storybook/test";
import { ChipButton } from "@/modules/events/components/chip-button";

const meta = {
  title: "Dashboard/Events/ChipButton",
  component: ChipButton,
  args: {
    children: "Show day",
    onClick: fn(),
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ChipButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Ghost: Story = {
  args: {
    variant: "ghost",
    children: "Copy from another event",
  },
};

export const WithCustomIcon: Story = {
  args: {
    children: "Duplicate",
    icon: <CopyIcon aria-hidden="true" className="size-3" />,
  },
};

export const Disabled: Story = {
  args: {
    children: "Copy from another event",
    variant: "ghost",
    disabled: true,
    title: "Coming soon",
  },
};
