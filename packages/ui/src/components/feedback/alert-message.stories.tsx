import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Button } from "../ui/button";
import { AlertMessage } from "./alert-message";

const onRetry = fn();

const meta = {
  title: "UI/Feedback/AlertMessage",
  component: AlertMessage,
  args: {
    title: "Unable to save",
    children: "Check the form and try again.",
    tone: "error",
  },
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(34rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AlertMessage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ErrorState: Story = {};

export const Success: Story = {
  args: {
    title: "Changes saved",
    children: "The workspace settings are now up to date.",
    role: "status",
    tone: "success",
  },
};

export const WarningWithAction: Story = {
  args: {
    title: "Plan limit approaching",
    children: "You are close to the active event limit for this workspace.",
    tone: "warning",
  },
  render: (args) => (
    <AlertMessage
      {...args}
      action={
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Review plan
        </Button>
      }
    />
  ),
};

export const NeutralCompact: Story = {
  args: {
    children: "Autosave runs when fields lose focus.",
    role: "status",
    size: "sm",
    tone: "neutral",
  },
};

export const LongContent: Story = {
  args: {
    title: "Sync delayed",
    children:
      "A long operational message should wrap without pushing the action out of the alert or clipping the icon alignment in compact settings layouts.",
    tone: "info",
  },
};
