import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { CheckInDetailSkeleton } from "./check-in-detail-skeleton";

const meta = {
  title: "Dashboard/CheckIn/CheckInDetailSkeleton",
  component: CheckInDetailSkeleton,
  decorators: [
    (Story) => (
      <div className="flex h-[44rem] min-h-0 w-[49rem] max-w-full flex-col">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/x/check-in" },
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof CheckInDetailSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shown while a freshly selected attendee's detail is fetching. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[aria-busy="true"]'),
    ).not.toBeNull();
  },
};

/** Mobile width — the same shape inside the full-width sheet. */
export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileSm" } },
  decorators: [
    (Story) => (
      <div className="flex h-[44rem] min-h-0 w-full flex-col">
        <Story />
      </div>
    ),
  ],
};
