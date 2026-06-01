import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArchiveIcon, PowerOffIcon, Trash2Icon } from "lucide-react";
import { fn } from "storybook/test";
import { DangerActionButton } from "@/components/form/danger-action-button";

const meta = {
  title: "Dashboard/Forms/DangerActionButton",
  component: DangerActionButton,
  args: {
    icon: ArchiveIcon,
    label: "Archive event",
    onClick: fn(),
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof DangerActionButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const Deactivate: Story = {
  args: {
    icon: PowerOffIcon,
    label: "Deactivate workspace",
  },
};

export const Delete: Story = {
  args: {
    icon: Trash2Icon,
    label: "Delete event",
  },
};
