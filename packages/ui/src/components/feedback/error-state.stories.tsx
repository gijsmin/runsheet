import type { Meta, StoryObj } from "@storybook/react-vite";
import { RefreshCwIcon } from "lucide-react";
import { Button } from "../ui/button";
import { ErrorState } from "./error-state";

const meta = {
  title: "UI/Feedback/ErrorState",
  component: ErrorState,
  args: {
    title: "Something went wrong",
    description: "An unexpected error occurred while loading this surface.",
  },
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-border bg-background">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
} satisfies Meta<typeof ErrorState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithIcon: Story = {
  args: {
    icon: <RefreshCwIcon aria-hidden="true" />,
  },
};

export const Danger: Story = {
  args: {
    role: "alert",
    tone: "danger",
    icon: <RefreshCwIcon aria-hidden="true" />,
    title: "We could not load your session",
    description:
      "Refresh the page or sign in again to continue working in this workspace.",
  },
};

export const WithEyebrow: Story = {
  args: {
    eyebrow: "404",
    title: "Page not found",
    description:
      "The page you were looking for is not available or has been moved.",
  },
};

export const WithAction: Story = {
  args: {
    icon: <RefreshCwIcon aria-hidden="true" />,
    actions: (
      <Button type="button" variant="outline" size="sm">
        <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
        Refresh
      </Button>
    ),
  },
};

export const FullScreen: Story = {
  args: {
    fullScreen: true,
    role: "alert",
    tone: "danger",
    icon: <RefreshCwIcon aria-hidden="true" />,
    title: "We could not load your session",
    description:
      "Refresh the page or sign in again to continue working in this workspace.",
    actions: (
      <Button type="button" variant="outline" size="sm">
        <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
        Refresh
      </Button>
    ),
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
