import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import {
  FULL_CAPABILITIES,
  MOCK_ASSIGNED_ITEMS,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { AssignedItemsOverviewSection } from "@/modules/attendees/components/assigned-items/assigned-items-overview-section";

const first = <T,>(items: readonly T[]): T => {
  const item = items[0];
  if (!item) throw new Error("Expected story element to be present.");
  return item;
};

const meta = {
  title: "Dashboard/Attendees/AssignedItems/OverviewSection",
  component: AssignedItemsOverviewSection,
  args: {
    // Full set: the section computes the 6/9 summary from all rows and caps the
    // displayed preview to 5 (matches the overview-tab design).
    assignedItems: MOCK_ASSIGNED_ITEMS,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    timezone: MOCK_TIMEZONE,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    canManage: true,
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    onAssign: fn(),
    onViewAll: fn(),
    onSaveAllocations: fn(async () => true),
    onRemoveAll: fn(async () => true),
    onViewActivity: fn(),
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
    await expect(canvas.getByText(/item types/i)).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /view all assigned items/i }),
    ).toBeInTheDocument();
  },
};

export const DetailsOnRowClick: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      first(
        canvas.getAllByRole("button", {
          name: /view weekend parking ticket details/i,
        }),
      ),
    );
    // The ⓘ opens the same details sheet the Items tab uses (a right-side dialog
    // titled with the item name).
    const dialog = await screen.findByRole("dialog");
    await expect(
      within(dialog).getByText("Weekend Parking Ticket"),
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
    // The empty row carries the "Assign item" action (the header action is
    // hidden while empty), so there is exactly one.
    await expect(
      canvas.getByRole("button", { name: "Assign item" }),
    ).toBeInTheDocument();
  },
};

export const EmptyMobile: Story = {
  args: { assignedItems: [] },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  decorators: [
    (Story) => (
      <div className="w-full bg-canvas pb-4">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
  },
};
