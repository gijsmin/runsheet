import type { Meta, StoryObj } from "@storybook/react-vite";
import { PendingState } from "./pending-state";

const meta = {
  title: "UI/Feedback/PendingState",
  component: PendingState,
  args: {
    fullScreen: false,
  },
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-border bg-background">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
} satisfies Meta<typeof PendingState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullScreen: Story = {
  args: {
    fullScreen: true,
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-svh bg-background">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
  },
};
