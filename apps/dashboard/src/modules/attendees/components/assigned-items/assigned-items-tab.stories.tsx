import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import {
  FULL_CAPABILITIES,
  MOCK_20_DATE_ITEMS,
  MOCK_APPROVAL_ITEMS,
  MOCK_ASSIGNED_ITEMS,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_EVENT_DATES,
  MOCK_MANY_DATE_ITEM,
  MOCK_RANGES,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { AssignedItemsTab } from "@/modules/attendees/components/assigned-items/assigned-items-tab";

const APPROVAL_CAPABILITIES = {
  canApproveAssignments: false,
  canManageApprovals: true,
  issuingEnabled: false,
  downloadEnabled: false,
};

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
    onApproveGroup: fn(),
    onDeclineGroup: fn(),
    onRevokeGroup: fn(),
    onRestoreGroup: fn(),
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
    // createdBy threads into the row subline ("Assigned … by Jules R.").
    // (Issuing is on here, so the date-only fallback is asserted in
    // ProductionApprovedOnly where the assigned subline is shown.)
    await expect(canvas.getAllByText(/by Jules R\./).length).toBeGreaterThan(0);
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
      canManageApprovals: false,
      issuingEnabled: false,
      downloadEnabled: false,
    },
    approvalEnabled: false,
    assignedItems: MOCK_ASSIGNED_ITEMS.filter(
      (copy) => copy.status === "APPROVED",
    ),
  },
  play: async ({ canvas }) => {
    // Issuing off → the assigned subline shows. The named copy renders
    // "Assigned … by Jules R."; copies without a createdBy fall back to the
    // date-only subline.
    await expect(canvas.getAllByText(/by Jules R\./).length).toBeGreaterThan(0);
    await expect(
      canvas.getAllByText(/^Assigned \w+ \d+$/).length,
    ).toBeGreaterThan(0);
  },
};

export const ManageApprovals: Story = {
  args: {
    assignedItems: MOCK_APPROVAL_ITEMS,
    capabilities: APPROVAL_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas, args }) => {
    // The pending VIP Wristband row offers approve/decline/revoke, not restore.
    await userEvent.click(
      canvas.getByRole("button", { name: /more actions for VIP Wristband/i }),
    );
    await expect(
      await screen.findByRole("menuitem", { name: "Approve" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "Decline" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "Revoke" }),
    ).toBeInTheDocument();
    await expect(
      screen.queryByRole("menuitem", { name: "Restore" }),
    ).toBeNull();

    await userEvent.click(screen.getByRole("menuitem", { name: "Approve" }));
    await expect(args.onApproveGroup).toHaveBeenCalledTimes(1);
  },
};

export const RestoreOnlyUnderRevokedFilter: Story = {
  args: {
    assignedItems: MOCK_APPROVAL_ITEMS,
    capabilities: APPROVAL_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas, args }) => {
    // Revoked rows are hidden from the default "All" view.
    await expect(canvas.queryByText("Meal voucher")).toBeNull();

    // Switch to the Revoked view via the toolbar More menu.
    await userEvent.click(canvas.getByRole("button", { name: "More" }));
    await userEvent.click(
      await screen.findByRole("menuitemcheckbox", { name: "Revoked" }),
    );

    // The revoked Meal voucher row now shows, and only Restore is offered.
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /more actions for Meal voucher/i,
      }),
    );
    await expect(
      await screen.findByRole("menuitem", { name: "Restore" }),
    ).toBeInTheDocument();
    await expect(
      screen.queryByRole("menuitem", { name: "Approve" }),
    ).toBeNull();

    await userEvent.click(screen.getByRole("menuitem", { name: "Restore" }));
    await expect(args.onRestoreGroup).toHaveBeenCalledTimes(1);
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

export const Empty: Story = {
  args: { assignedItems: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
    // The minimal empty offers an inline "Assign item" action when manageable.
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
      <div className="w-full bg-canvas">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
  },
};
