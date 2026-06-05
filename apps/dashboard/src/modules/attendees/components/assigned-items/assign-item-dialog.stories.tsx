import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import { MOCK_ASSIGN_DESIGN_ITEMS } from "@/modules/attendees/components/assigned-items/assigned-items.mock";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/AssignDialog",
  component: AssignItemDialog,
  args: {
    open: true,
    onOpenChange: fn(),
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    eligibleItems: MOCK_ASSIGN_DESIGN_ITEMS,
    approvalEnabled: true,
    onAssign: fn(),
  },
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof AssignItemDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

const pickItem = async (name: RegExp) => {
  await userEvent.click(
    await screen.findByRole("button", { name: /select an item to assign/i }),
  );
  await userEvent.click(await screen.findByRole("button", { name }));
};

const clickDate = async (name: string) => {
  await userEvent.click(await screen.findByRole("button", { name }));
};

/** assign.png — nothing chosen: only the item selector + dashed hint; the
 * footer reads the plain "Assign items" and is disabled (never "Assign 0"). */
export const EmptyDesktop: Story = {
  play: async () => {
    await expect(
      await screen.findByText(/date options appear only when the item/i),
    ).toBeInTheDocument();
    await expect(
      screen.queryByRole("button", { name: /assign 0 items/i }),
    ).not.toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
  },
};

/** assign.no-dates.png — a no-date item: helper line + quantity, no date
 * controls. The footer counts the uniform quantity ("Assign 1 item"). */
export const NoDateDesktop: Story = {
  play: async () => {
    await pickItem(/weekend ticket/i);
    await expect(
      await screen.findByText(/covers all festival days/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 1 item$/i }),
    ).toBeEnabled();
  },
};

/** assign.multi-date.png — uniform quantity applied across the selected dates;
 * the math line + "Set quantity per date" link appear once 2 dates are picked. */
export const MultiDateUniformDesktop: Story = {
  play: async () => {
    await pickItem(/meal voucher/i);
    await clickDate("Fri 21 Jun");
    await clickDate("Sun 23 Jun");
    await expect(
      await screen.findByRole("button", { name: /set quantity per date/i }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 2 items/i }),
    ).toBeInTheDocument();
  },
};

/** assign.multi-date-specific.png — per-date mode: the global stepper is hidden,
 * one stepper per date, a total row, and the "use the same quantity" link. */
export const MultiDatePerDateDesktop: Story = {
  play: async () => {
    await pickItem(/meal voucher/i);
    await clickDate("Fri 21 Jun");
    await clickDate("Sun 23 Jun");
    await userEvent.click(
      await screen.findByRole("button", { name: /set quantity per date/i }),
    );
    await expect(
      await screen.findByText("Quantity per date"),
    ).toBeInTheDocument();
    await expect(await screen.findByText("2 total")).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", {
        name: /use the same quantity for all dates/i,
      }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 2 items/i }),
    ).toBeInTheDocument();
  },
};

/** assign.many-date.png — the inline searchable date grid with All / Show days /
 * Clear controls and a "0 of 14 selected" count; the footer stays disabled. */
export const ManyDateEmptyDesktop: Story = {
  play: async () => {
    await pickItem(/drink tokens/i);
    await expect(
      await screen.findByText(/0 of 14 selected/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^show days$/i }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
  },
};

/** assign.many-date-selected.png — six show days selected → "6 of 14 selected"
 * and "Assign 6 items". */
export const ManyDateSelectedDesktop: Story = {
  play: async () => {
    await pickItem(/drink tokens/i);
    // "Show days" selects only the show days but keeps every date visible.
    await userEvent.click(
      await screen.findByRole("button", { name: /^show days$/i }),
    );
    await expect(
      await screen.findByText(/6 of 14 selected/i),
    ).toBeInTheDocument();
    // A non-show day is still listed in the grid (not filtered out).
    await expect(
      await screen.findByRole("button", { name: "Mon 8 Jun" }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 6 items/i }),
    ).toBeInTheDocument();
  },
};

/** Realistic schedule with long, wrapping named dates (Build-up / Show /
 * Build-off). Verifies the "All" and "Clear" controls drive the selection. */
export const ManyDateNamedDesktop: Story = {
  play: async () => {
    await pickItem(/day crew pass/i);
    await userEvent.click(
      await screen.findByRole("button", { name: /^all$/i }),
    );
    await expect(
      await screen.findByText(/17 of 17 selected/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 17 items/i }),
    ).toBeInTheDocument();
    await userEvent.click(
      await screen.findByRole("button", { name: /^clear$/i }),
    );
    await expect(
      await screen.findByText(/0 of 17 selected/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
    // "Show days" selects only the two show days, every date still listed.
    await userEvent.click(
      await screen.findByRole("button", { name: /^show days$/i }),
    );
    await expect(
      await screen.findByText(/2 of 17 selected/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: "Build-up Day 1" }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 2 items/i }),
    ).toBeInTheDocument();
  },
};

/** assign.many-date-specific.png — many dates in per-date mode: scroll-
 * constrained quantity rows + total, still "Assign 6 items". */
export const ManyDatePerDateDesktop: Story = {
  play: async () => {
    await pickItem(/drink tokens/i);
    await userEvent.click(
      await screen.findByRole("button", { name: /^show days$/i }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /set quantity per date/i }),
    );
    await expect(
      await screen.findByText("Quantity per date"),
    ).toBeInTheDocument();
    await expect(await screen.findByText("6 total")).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 6 items/i }),
    ).toBeInTheDocument();
  },
};

/** assign.mobile.png — empty state in the bottom sheet. */
export const EmptyMobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    await expect(
      await screen.findByText(/date options appear only when the item/i),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
  },
};

/** assign.no-dates.mobile.png — a no-date item in the bottom sheet. */
export const NoDateMobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    await pickItem(/weekend ticket/i);
    await expect(
      await screen.findByRole("button", { name: /assign 1 item$/i }),
    ).toBeEnabled();
  },
};

/** assign-multi-date.mobile.png — a per-date item selected with the date chips
 * not yet chosen; the footer stays disabled until a date is picked. */
export const MultiDateMobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    await pickItem(/meal voucher/i);
    await expect(
      await screen.findByRole("button", { name: "Fri 21 Jun" }),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
  },
};

/** assign.multi-date-specific.mobile.png — per-date mode in the bottom sheet. */
export const MultiDatePerDateMobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    await pickItem(/meal voucher/i);
    await clickDate("Fri 21 Jun");
    await clickDate("Sun 23 Jun");
    await userEvent.click(
      await screen.findByRole("button", { name: /set quantity per date/i }),
    );
    await expect(
      await screen.findByText("Quantity per date"),
    ).toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /assign 2 items/i }),
    ).toBeInTheDocument();
  },
};
