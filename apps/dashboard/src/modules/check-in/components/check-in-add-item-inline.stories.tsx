import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import { CheckInAddItemInline } from "./check-in-add-item-inline";

const ITEMS: readonly AssignableItemOption[] = [
  {
    id: "i1",
    name: "VIP wristband",
    icon: "wristband",
    supportsDates: false,
    dates: [],
  },
  {
    id: "i2",
    name: "Meal voucher",
    icon: "meal",
    supportsDates: true,
    dates: [{ id: "d2", label: "Show Day 2" }],
  },
  {
    id: "i3",
    name: "Parking pass",
    icon: "parking",
    supportsDates: false,
    dates: [],
  },
  {
    id: "i4",
    name: "Drink token",
    icon: "drink",
    supportsDates: false,
    dates: [],
  },
];

const meta = {
  title: "Dashboard/CheckIn/CheckInAddItemInline",
  component: CheckInAddItemInline,
  args: {
    eligibleItems: ITEMS,
    activeDateId: "d2",
    canApproveItems: true,
    busy: false,
    onAssign: fn(async () => true),
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[36rem] max-w-full rounded-lg border border-border-1 bg-surface-2 p-3">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/x/check-in" },
    layout: "centered",
  },
} satisfies Meta<typeof CheckInAddItemInline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The bottom action row swapped for the inline assign row; Assign is disabled
 * until an item is chosen (the picker opens on focus/click). */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("combobox")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /assign/i }),
    ).toBeDisabled();
  },
};

/** Typing opens the picker and filters the option list by item name. */
export const Filtered: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole("combobox"), "meal");
    await expect(screen.getByText("Meal voucher")).toBeVisible();
    await expect(screen.queryByText("Parking pass")).toBeNull();
  },
};

/** Selecting a date-specific item assigns it for the active date at quantity 1. */
export const SelectAndAssign: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole("combobox"), "meal");
    await userEvent.click(screen.getByText("Meal voucher"));
    const assign = canvas.getByRole("button", { name: /assign/i });
    await expect(assign).toBeEnabled();
    await userEvent.click(assign);
    await expect(args.onAssign).toHaveBeenCalledWith([
      { itemId: "i2", eventDateId: "d2", quantity: 1, status: "APPROVED" },
    ]);
  },
};

/** Without item.approve, newly assigned copies start pending review. */
export const PendingWhenCannotApprove: Story = {
  args: { canApproveItems: false },
  play: async ({ canvas, args }) => {
    await userEvent.type(canvas.getByRole("combobox"), "vip");
    await userEvent.click(screen.getByText("VIP wristband"));
    await userEvent.click(canvas.getByRole("button", { name: /assign/i }));
    await expect(args.onAssign).toHaveBeenCalledWith([
      { itemId: "i1", eventDateId: null, quantity: 1, status: "PENDING" },
    ]);
  },
};

/** Quantity cannot go below 1 — the decrement is disabled at the floor. */
export const QuantityFloor: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /decrease quantity/i }),
    ).toBeDisabled();
  },
};

/** Cancel restores the bottom action row. */
export const Cancel: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /cancel/i }));
    await expect(args.onClose).toHaveBeenCalled();
  },
};

/** Narrow panes stack the controls so they stay thumb-friendly. */
export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileSm" } },
  decorators: [
    (Story) => (
      <div className="w-full rounded-lg border border-border-1 bg-surface-2 p-3">
        <Story />
      </div>
    ),
  ],
};
