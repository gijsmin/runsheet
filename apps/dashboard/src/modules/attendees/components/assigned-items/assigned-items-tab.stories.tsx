import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { AssignedItemsTab } from "@/modules/attendees/components/assigned-items/assigned-items-tab";
import {
  FULL_CAPABILITIES,
  MOCK_20_DATE_ITEMS,
  MOCK_ASSIGNED_ITEMS,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_EVENT_DATES,
  MOCK_MANY_DATE_ITEM,
  MOCK_RANGES,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/ItemsTab",
  component: AssignedItemsTab,
  args: {
    assignedItems: MOCK_ASSIGNED_ITEMS,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    eventDates: MOCK_EVENT_DATES,
    ranges: MOCK_RANGES,
    timezone: MOCK_TIMEZONE,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    canManage: true,
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    onAssign: fn(),
    onEditSubmit: fn(),
    onRemoveGroup: fn(),
    onDownload: fn(),
    onDownloadCopy: fn(),
  },
  decorators: [
    (Story) => (
      <div className="mx-auto w-[714px] max-w-full overflow-hidden rounded-xl border border-border-2 bg-canvas">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof AssignedItemsTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Backstage Wristband")).toBeInTheDocument();
    await expect(canvas.getByText("Weekend Ticket")).toBeInTheDocument();
    await expect(canvas.getByText(/total assigned/)).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /pending review/i }),
    ).toBeInTheDocument();
  },
};

export const EditingInline: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /edit weekend ticket/i }),
    );
    await expect(await canvas.findByText("Assignment")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Save" }),
    ).toBeInTheDocument();
  },
};

export const FilteredPending: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /pending review/i }),
    );
    await expect(canvas.getByText("VIP Wristband")).toBeInTheDocument();
    await expect(canvas.queryByText("Backstage Wristband")).toBeNull();
  },
};

export const TwentyDates: Story = {
  args: {
    assignedItems: MOCK_20_DATE_ITEMS,
    eligibleItems: [...MOCK_ELIGIBLE_ITEMS, MOCK_MANY_DATE_ITEM],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Day crew pass").length).toBeGreaterThan(
      5,
    );
  },
};

export const ProductionApprovedOnly: Story = {
  args: {
    capabilities: {
      canApproveAssignments: false,
      issuingEnabled: false,
      downloadEnabled: false,
    },
    approvalEnabled: false,
    assignedItems: MOCK_ASSIGNED_ITEMS.filter(
      (copy) => copy.status === "APPROVED",
    ),
  },
};

export const Mobile: Story = {
  parameters: {
    viewport: { defaultViewport: "mobileLg" },
  },
  decorators: [
    (Story) => (
      <div className="w-full bg-canvas">
        <Story />
      </div>
    ),
  ],
};
