import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen } from "storybook/test";
import { AssignedItemInspect } from "@/modules/attendees/components/assigned-items/assigned-item-inspect";
import {
  FULL_CAPABILITIES,
  MOCK_ASSIGNED_ITEMS,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";

const ROWS = groupAssignedItems(MOCK_ASSIGNED_ITEMS);
const rowById = (itemId: string) => {
  const row = ROWS.find((candidate) => candidate.item.id === itemId);
  if (!row) throw new Error(`mock row not found: ${itemId}`);
  return row;
};
const singleRow = rowById("i-parking");
// Matches the inspect design reference (`items-tab.inspect.multiple-quantity`):
// 2× Meal voucher · Sat Jun 20, issued + downloadable.
const multipleRow = rowById("i-meal");

const meta = {
  title: "Dashboard/Attendees/AssignedItems/Inspect",
  component: AssignedItemInspect,
  args: {
    open: true,
    onOpenChange: fn(),
    capabilities: FULL_CAPABILITIES,
    timezone: MOCK_TIMEZONE,
    onDownloadAll: fn(),
    onDownloadCopy: fn(),
  },
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof AssignedItemInspect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SingleQuantity: Story = {
  args: { row: singleRow },
  play: async () => {
    await expect(await screen.findByText(/Lot A/)).toBeInTheDocument();
    await expect(screen.getByText("Assigned")).toBeInTheDocument();
    await expect(screen.getByText("Status")).toBeInTheDocument();
  },
};

export const MultipleQuantity: Story = {
  args: { row: multipleRow },
  play: async () => {
    await expect(
      await screen.findByText("Individual copies"),
    ).toBeInTheDocument();
    await expect(screen.getByText("01")).toBeInTheDocument();
    await expect(screen.getByText("02")).toBeInTheDocument();
  },
};

export const Mobile: Story = {
  args: { row: multipleRow },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};
