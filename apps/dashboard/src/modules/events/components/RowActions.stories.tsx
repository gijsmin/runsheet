import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RowActions } from "@/modules/events/components/row-actions";

const meta = {
  title: "Dashboard/Events/RowActions",
  component: RowActions,
  args: {
    onDuplicate: fn(),
    onRemove: fn(),
    duplicateLabel: "Duplicate row",
    removeLabel: "Remove row",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof RowActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
