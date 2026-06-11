import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { AssignedItemEditForm } from "@/modules/attendees/components/assigned-items/assigned-item-edit-form";
import {
  FULL_CAPABILITIES,
  MOCK_ASSIGNED_ITEMS,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_RANGES,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { groupAssignedItems } from "@/modules/attendees/lib/assigned-items-grouping";

const ROWS = groupAssignedItems(MOCK_ASSIGNED_ITEMS);
const rowById = (itemId: string) => {
  const row = ROWS.find((candidate) => candidate.item.id === itemId);
  if (!row) throw new Error(`mock row not found: ${itemId}`);
  return row;
};
const mealRow = rowById("i-meal");
// i-parking has a single valid date (Weekend), exercising the read-only chip.
const parkingRow = rowById("i-parking");

const meta = {
  title: "Dashboard/Attendees/AssignedItems/EditForm",
  component: AssignedItemEditForm,
  args: {
    row: mealRow,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    ranges: MOCK_RANGES,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    onCancel: fn(),
    onRemove: fn(),
    onSubmit: fn(),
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
} satisfies Meta<typeof AssignedItemEditForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Resting: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Assignment")).toBeInTheDocument();
    await expect(canvas.getByText("Date")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
  },
};

export const AddingCopy: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /increase quantity/i }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Weekend" }));
    // Adding a copy makes the form dirty (Save enabled) and, with approval
    // permission, offers the secondary "Save & approve".
    await expect(
      canvas.getByRole("button", { name: "Save & approve" }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
};

/** Single valid date: the Date row shows one non-interactive, selected chip. */
export const SingleDate: Story = {
  args: { row: parkingRow },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Date")).toBeInTheDocument();
    await expect(canvas.getByText("Weekend")).toBeInTheDocument();
  },
};

export const Mobile: Story = {
  args: { layout: "mobile" },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  decorators: [
    (Story) => (
      <div className="w-full bg-canvas">
        <Story />
      </div>
    ),
  ],
};
