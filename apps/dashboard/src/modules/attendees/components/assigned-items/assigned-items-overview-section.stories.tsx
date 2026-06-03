import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { AssignedItemsOverviewSection } from "@/modules/attendees/components/assigned-items/assigned-items-overview-section";
import {
  FULL_CAPABILITIES,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_OVERVIEW_ITEMS,
  MOCK_RANGES,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/OverviewSection",
  component: AssignedItemsOverviewSection,
  args: {
    assignedItems: MOCK_OVERVIEW_ITEMS,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    ranges: MOCK_RANGES,
    timezone: MOCK_TIMEZONE,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    canManage: true,
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    onAssign: fn(),
    onViewAll: fn(),
    onDownload: fn(),
    onDownloadCopy: fn(),
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-[544px] max-w-full bg-canvas pb-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof AssignedItemsOverviewSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Assigned items")).toBeInTheDocument();
    await expect(canvas.getByText(/total assigned/)).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /view all assigned items/i }),
    ).toBeInTheDocument();
  },
};

export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  decorators: [
    (Story) => (
      <div className="w-full bg-canvas pb-4">
        <Story />
      </div>
    ),
  ],
};

export const Empty: Story = {
  args: { assignedItems: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
  },
};
