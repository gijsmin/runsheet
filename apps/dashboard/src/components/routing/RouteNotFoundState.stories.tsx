import type { Meta, StoryObj } from "@storybook/react-vite";
import { RouteNotFoundState } from "@/components/routing/route-not-found-state";

const meta = {
  title: "Dashboard/Routing/RouteNotFoundState",
  component: RouteNotFoundState,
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
    app: {
      route: "/demo/events",
    },
    layout: "centered",
  },
} satisfies Meta<typeof RouteNotFoundState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullScreen: Story = {
  args: {
    fullScreen: true,
  },
  decorators: [
    (Story) => (
      <div className="min-h-svh bg-background">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
  },
};
