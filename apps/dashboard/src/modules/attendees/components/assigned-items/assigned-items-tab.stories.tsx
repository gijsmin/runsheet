import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import {
  FULL_CAPABILITIES,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_EVENT_DATES,
  MOCK_TAB_EDITOR_ITEMS,
  MOCK_TAB_ITEMS,
  MOCK_TAB_MIXED_ITEMS,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { AssignedItemsTab } from "@/modules/attendees/components/assigned-items/assigned-items-tab";
import { PRODUCTION_CAPABILITIES } from "@/modules/attendees/lib/assigned-items-types";

const expandMealVoucher = async (
  canvas: ReturnType<typeof within>,
): Promise<void> => {
  await userEvent.click(
    canvas.getByRole("button", { name: /expand meal voucher/i }),
  );
};

const allocationRow = (root: HTMLElement, contextId: string): HTMLElement => {
  const el = root.querySelector<HTMLElement>(
    `[data-allocation-context="${contextId}"]`,
  );
  if (!el) throw new Error(`allocation row ${contextId} not found`);
  return el;
};

const meta = {
  title: "Dashboard/Attendees/AssignedItems/ItemsTab",
  component: AssignedItemsTab,
  args: {
    assignedItems: MOCK_TAB_ITEMS,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    eventDates: MOCK_EVENT_DATES,
    timezone: MOCK_TIMEZONE,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    canManage: true,
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    onAssign: fn(),
    onSaveAllocations: fn(async () => true),
    onRemoveAll: fn(async () => true),
    onViewActivity: fn(),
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

export const GroupedDefault: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    await expect(canvas.getByText("Backstage Wristband")).toBeInTheDocument();
    await expect(canvas.getByText("14 of 17 issued")).toBeInTheDocument();
    // Dedicated per-row info icon (promoted out of the ⋯ menu).
    await expect(
      canvas.getByRole("button", { name: /view meal voucher details/i }),
    ).toBeInTheDocument();
  },
};

export const ManyDatesExpanded: Story = {
  play: async ({ canvas }) => {
    await expandMealVoucher(canvas);
    await expect(
      await canvas.findByText("Show 9 more dates · 17 total"),
    ).toBeInTheDocument();
  },
};

export const MobileList: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  decorators: [
    (Story) => (
      <div className="w-full bg-canvas">
        <Story />
      </div>
    ),
  ],
};

export const FilteredList: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /downloadable/i }),
    );
    await expect(canvas.getByText(/Showing/)).toBeInTheDocument();
  },
};

export const FilteredEmpty: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: /search assigned items/i }),
      "vip parking",
    );
    await expect(await canvas.findByText(/No items match/)).toBeInTheDocument();
  },
};

export const EmptyList: Story = {
  args: { assignedItems: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned yet")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Assign item" }),
    ).toBeInTheDocument();
  },
};

export const ExpandedDateSpecific: Story = {
  args: { assignedItems: MOCK_TAB_EDITOR_ITEMS },
  play: async ({ canvas }) => {
    await expandMealVoucher(canvas);
    await expect(await canvas.findByText("Mon Jun 22")).toBeInTheDocument();
    await expect(canvas.getByText("Sat Jun 20")).toBeInTheDocument();
    // Clean-state editor footer: "Done" + "No unsaved changes" caption.
    await expect(
      canvas.getByRole("button", { name: "Done" }),
    ).toBeInTheDocument();
    await expect(canvas.getByText("No unsaved changes")).toBeInTheDocument();
  },
};

export const ExpandedNonDateSpecific: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /expand vip wristband/i }),
    );
    await expect(await canvas.findByText("Quantity")).toBeInTheDocument();
  },
};

export const ExpandedMixedStatus: Story = {
  args: { assignedItems: MOCK_TAB_MIXED_ITEMS },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("5 approved · 1 pending"),
    ).toBeInTheDocument();
    await expandMealVoucher(canvas);
    await expect(await canvas.findByText("Jun 21")).toBeInTheDocument();
  },
};

export const UnsavedChanges: Story = {
  args: { assignedItems: MOCK_TAB_EDITOR_ITEMS },
  play: async ({ canvas, canvasElement }) => {
    await expandMealVoucher(canvas);
    await userEvent.click(
      within(allocationRow(canvasElement, "d-sun")).getByLabelText(
        "Increase quantity",
      ),
    );
    await expect(await canvas.findByText(/was 3/)).toBeInTheDocument();
    await expect(
      canvas.getByText("Unsaved changes may require review"),
    ).toBeInTheDocument();
  },
};

export const SavingRow: Story = {
  args: {
    assignedItems: MOCK_TAB_EDITOR_ITEMS,
    onSaveAllocations: fn(() => new Promise<boolean>(() => undefined)),
  },
  play: async ({ canvas, canvasElement }) => {
    await expandMealVoucher(canvas);
    await userEvent.click(
      within(allocationRow(canvasElement, "d-sun")).getByLabelText(
        "Increase quantity",
      ),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(await canvas.findByText("Saving…")).toBeInTheDocument();
  },
};

export const IssuedQuantityGuard: Story = {
  args: { assignedItems: MOCK_TAB_EDITOR_ITEMS },
  play: async ({ canvas, canvasElement }) => {
    await expandMealVoucher(canvas);
    const decrease = within(
      allocationRow(canvasElement, "d-sun"),
    ).getByLabelText("Decrease quantity");
    await userEvent.click(decrease); // 3 → 2 (issued floor)
    await userEvent.click(decrease); // 2 → guard
    await expect(
      await canvas.findByText(/Cannot reduce below 2/),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("Resolve the issue above to save"),
    ).toBeInTheDocument();
  },
};

export const RemoveAllConfirm: Story = {
  args: { assignedItems: MOCK_TAB_EDITOR_ITEMS },
  play: async ({ canvas }) => {
    await expandMealVoucher(canvas);
    await userEvent.click(canvas.getByRole("button", { name: "Remove all" }));
    await expect(
      await screen.findByText(/Remove all Meal voucher/),
    ).toBeInTheDocument();
    await expect(
      screen.getByText("4 issued allocations will remain."),
    ).toBeInTheDocument();
  },
};

export const RowMoreMenu: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /more actions for Meal voucher/i }),
    );
    await expect(
      await screen.findByRole("menuitem", { name: "View details" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "View activity" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "Remove unissued" }),
    ).toBeInTheDocument();
  },
};

/** Production capabilities: issuing/download gated off — no issued sublines,
 *  no download icons, no locked rows. */
/**
 * Visual regression for production capabilities OFF: no issued summaries, no
 * download icons, and — once expanded — no locked rows or disabled-stepper
 * placeholders (every editable date keeps a live stepper).
 */
export const ProductionGated: Story = {
  args: { capabilities: PRODUCTION_CAPABILITIES },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    // No issued summaries anywhere.
    await expect(canvas.queryByText("14 of 17 issued")).toBeNull();
    await expect(canvas.queryByText("All issued")).toBeNull();
    await expect(canvas.queryByText("Not issued")).toBeNull();
    // No download affordances.
    await expect(
      canvas.queryByRole("button", { name: /download/i }),
    ).toBeNull();
    // Expanded editor: no locked rows, live steppers, no guard/issued labels.
    await expandMealVoucher(canvas);
    await expect(
      await canvas.findByText("Show 9 more dates · 17 total"),
    ).toBeInTheDocument();
    await expect(canvas.queryByText("Locked")).toBeNull();
    await expect(
      canvas.getAllByLabelText("Increase quantity").length,
    ).toBeGreaterThan(0);
  },
};
