import type { Meta, StoryObj } from "@storybook/react-vite";
import { Checkbox } from "./checkbox";

const meta = {
  title: "UI/Primitives/Checkbox",
  component: Checkbox,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <Checkbox id="reminders-unchecked" />
      <label htmlFor="reminders-unchecked">Send arrival reminders</label>
    </div>
  ),
};

export const Checked: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <Checkbox id="reminders-checked" defaultChecked />
      <label htmlFor="reminders-checked">Send arrival reminders</label>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Checkbox id="reminders-disabled" disabled />
        <label htmlFor="reminders-disabled">Send arrival reminders</label>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Checkbox id="checkin-disabled" disabled defaultChecked />
        <label htmlFor="checkin-disabled">Notify on check-in</label>
      </div>
    </div>
  ),
};
