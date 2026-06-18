import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./badge";

const meta = {
  title: "UI/Primitives/Badge",
  component: Badge,
  args: {
    children: "Approved",
    variant: "default",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-2">
      <Badge {...args} variant="default">
        Approved
      </Badge>
      <Badge {...args} variant="secondary">
        Pending
      </Badge>
      <Badge {...args} variant="destructive">
        Declined
      </Badge>
      <Badge {...args} variant="outline">
        Draft
      </Badge>
      <Badge {...args} variant="ghost">
        Archived
      </Badge>
      <Badge {...args} variant="link">
        View details
      </Badge>
    </div>
  ),
};

export const WithCount: Story = {
  args: { children: "12", variant: "secondary" },
};
