import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RouteErrorState } from "@/components/routing/route-error-state";

const meta = {
  title: "Dashboard/Routing/RouteErrorState",
  component: RouteErrorState,
  args: {
    fullScreen: false,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-border bg-background">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof RouteErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithMessage: Story = {
  args: {
    message:
      "We could not load this workspace session. Refresh the page or sign in again.",
  },
};

export const WithRetryAction: Story = {
  args: {
    message: "The route failed to load after the session check timed out.",
    onRetry: fn(),
  },
};

export const FullScreen: Story = {
  args: {
    fullScreen: true,
    onRetry: fn(),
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
