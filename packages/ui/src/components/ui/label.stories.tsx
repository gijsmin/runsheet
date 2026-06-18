import type { Meta, StoryObj } from "@storybook/react-vite";
import { Input } from "./input";
import { Label } from "./label";

const meta = {
  title: "UI/Primitives/Label",
  component: Label,
  args: {
    children: "Workspace name",
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithInput: Story = {
  render: (args) => (
    <div className="flex w-72 flex-col gap-2">
      <Label {...args} htmlFor="workspace-name">
        Workspace name
      </Label>
      <Input id="workspace-name" placeholder="Acme Events" />
    </div>
  ),
};

export const WithDisabledControl: Story = {
  render: (args) => (
    <div className="flex w-72 flex-col gap-2">
      <Label {...args} htmlFor="workspace-slug">
        Workspace URL
      </Label>
      <Input id="workspace-slug" defaultValue="acme-events" disabled />
    </div>
  ),
};
