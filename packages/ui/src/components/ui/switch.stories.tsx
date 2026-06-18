import type { Meta, StoryObj } from "@storybook/react-vite";
import { Switch } from "./switch";

const meta = {
  title: "UI/Primitives/Switch",
  component: Switch,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <Switch id="auto-approve-off" />
      <label htmlFor="auto-approve-off">Auto-approve guest list</label>
    </div>
  ),
};

export const On: Story = {
  render: () => (
    <div className="flex items-center gap-2 text-sm">
      <Switch id="auto-approve-on" defaultChecked />
      <label htmlFor="auto-approve-on">Auto-approve guest list</label>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Switch size="sm" defaultChecked />
      <Switch size="default" defaultChecked />
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Switch id="auto-approve-disabled" disabled />
        <label htmlFor="auto-approve-disabled">Auto-approve guest list</label>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <Switch id="reminders-disabled" disabled defaultChecked />
        <label htmlFor="reminders-disabled">Send arrival reminders</label>
      </div>
    </div>
  ),
};
