import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { AssignItemDialog } from "@/modules/attendees/components/assigned-items/assign-item-dialog";
import {
  MOCK_ELIGIBLE_ITEMS,
  MOCK_MANY_DATE_ITEM,
  MOCK_RANGES,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/AssignDialog",
  component: AssignItemDialog,
  args: {
    open: true,
    onOpenChange: fn(),
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    ranges: MOCK_RANGES,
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
  const input = await screen.findByPlaceholderText("Select an item");
  await userEvent.click(input);
  await userEvent.click(await screen.findByRole("option", { name }));
};

export const SingleDate: Story = {
  play: async () => {
    await pickItem(/weekend ticket/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Weekend" }),
    );
    await expect(
      await screen.findByRole("button", { name: /assign 1 item/i }),
    ).toBeInTheDocument();
  },
};

export const MultiDate: Story = {
  play: async () => {
    await pickItem(/meal voucher/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Sat Jun 20" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Sun Jun 21" }),
    );
    // One uniform quantity (1) across the two selected dates → 2 copies total.
    await expect(
      await screen.findByRole("button", { name: /assign 2 items/i }),
    ).toBeInTheDocument();
  },
};

/**
 * Nothing selected: the primary/secondary actions read plainly ("Assign items"
 * / "Assign & approve") and stay disabled — never the awkward "Assign 0 items".
 */
export const EmptyZeroState: Story = {
  args: { canApprove: true },
  play: async () => {
    await expect(
      screen.queryByRole("button", { name: /assign 0 items/i }),
    ).not.toBeInTheDocument();
    await expect(
      await screen.findByRole("button", { name: /^assign items$/i }),
    ).toBeDisabled();
    await expect(
      await screen.findByRole("button", { name: /^assign & approve$/i }),
    ).toBeDisabled();
  },
};

/**
 * Multi-date with the optional per-date override: turning on "Customize
 * quantities per date" reveals a quantity input per selected date.
 */
export const PerDateCustomized: Story = {
  play: async () => {
    await pickItem(/meal voucher/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Sat Jun 20" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Sun Jun 21" }),
    );
    const toggle = await screen.findByRole("checkbox", {
      name: /customize quantities per date/i,
    });
    await userEvent.click(toggle);
    await expect(toggle).toBeChecked();
  },
};

export const ManyDates: Story = {
  args: {
    eligibleItems: [...MOCK_ELIGIBLE_ITEMS, MOCK_MANY_DATE_ITEM],
  },
  play: async () => {
    await pickItem(/day crew pass/i);
    await expect(
      await screen.findByRole("button", { name: /choose dates/i }),
    ).toBeInTheDocument();
  },
};

export const MultipleItemsDraft: Story = {
  play: async () => {
    await pickItem(/vip credential/i);
    await userEvent.click(
      await screen.findByRole("button", { name: /add to draft/i }),
    );
    await pickItem(/weekend ticket/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Weekend" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /add to draft/i }),
    );
    await expect(
      await screen.findByText("Assignments to add"),
    ).toBeInTheDocument();
  },
};

export const PendingByDefault: Story = {
  play: async () => {
    await pickItem(/weekend ticket/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Weekend" }),
    );
    // Review-first: a non-approver only sees the plain Assign action, and the
    // preview flags that the new copy will require review.
    await expect(
      await screen.findByRole("button", { name: /assign 1 item/i }),
    ).toBeInTheDocument();
    await expect(
      screen.queryByRole("button", { name: /assign & approve/i }),
    ).not.toBeInTheDocument();
    await expect(
      await screen.findByText(/require review/i),
    ).toBeInTheDocument();
  },
};

export const AssignAndApprove: Story = {
  args: { canApprove: true, onAssign: fn() },
  play: async ({ args }) => {
    await pickItem(/weekend ticket/i);
    await userEvent.click(
      await screen.findByRole("button", { name: "Weekend" }),
    );
    // An item.approve holder also gets the elevated "Assign & approve" action,
    // which assigns the new copies straight to APPROVED.
    const approveButton = await screen.findByRole("button", {
      name: /assign & approve 1/i,
    });
    await userEvent.click(approveButton);
    await expect(args.onAssign).toHaveBeenCalledWith([
      expect.objectContaining({ status: "APPROVED" }),
    ]);
  },
};

export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};
