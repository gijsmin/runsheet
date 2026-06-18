import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator } from "./separator";

const meta = {
  title: "UI/Primitives/Separator",
  component: Separator,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: () => (
    <div className="w-64 space-y-3">
      <div>
        <p className="font-medium">General admission</p>
        <p className="text-muted-foreground">Doors open at 19:00</p>
      </div>
      <Separator />
      <div>
        <p className="font-medium">VIP entrance</p>
        <p className="text-muted-foreground">Gate C, badge required</p>
      </div>
    </div>
  ),
};

export const Vertical: Story = {
  render: () => (
    <div className="flex h-8 items-center gap-3 text-sm">
      <span>842 checked in</span>
      <Separator orientation="vertical" />
      <span>158 pending</span>
      <Separator orientation="vertical" />
      <span>1,000 invited</span>
    </div>
  ),
};
