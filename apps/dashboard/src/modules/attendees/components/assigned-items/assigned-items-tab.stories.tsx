import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import {
  FULL_CAPABILITIES,
  MOCK_APPROVAL_ITEMS,
  MOCK_ASSIGNED_ITEMS,
  MOCK_ELIGIBLE_ITEMS,
  MOCK_EVENT_DATES,
  MOCK_TIMEZONE,
} from "@/modules/attendees/components/assigned-items/assigned-items.mock";
import { AssignedItemsTab } from "@/modules/attendees/components/assigned-items/assigned-items-tab";
import type { GroupableAssignedItem } from "@/modules/attendees/lib/assigned-items-types";

const APPROVAL_CAPABILITIES = {
  canApproveAssignments: false,
  canManageApprovals: true,
  issuingEnabled: false,
  downloadEnabled: false,
};

const PRODUCTION_CAPABILITIES = {
  canApproveAssignments: false,
  canManageApprovals: false,
  issuingEnabled: false,
  downloadEnabled: false,
};

const first = <T,>(items: readonly T[]): T => {
  const item = items[0];
  if (!item) throw new Error("Expected story element to be present.");
  return item;
};

const baseCopy = (
  overrides: Partial<GroupableAssignedItem>,
): GroupableAssignedItem => ({
  id: "story-copy",
  status: "APPROVED",
  createdAt: "2026-06-14T10:00:00.000Z",
  updatedAt: "2026-06-14T10:00:00.000Z",
  assignedByName: "Jules R.",
  deletedAt: null,
  issue: null,
  downloadable: null,
  item: {
    id: "story-item",
    name: "Story item",
    category: "Access",
    description: "Story description",
    icon: "key",
    color: "#5E6AD2",
  },
  eventDate: null,
  ...overrides,
});

const DECLINED_ONLY: GroupableAssignedItem[] = [
  baseCopy({
    id: "declined-1",
    status: "DECLINED",
    item: {
      id: "i-declined-only",
      name: "Declined wristband",
      category: "Wristband",
      description: "Not approved",
      icon: "wristband",
      color: "#8B5CF6",
    },
  }),
];

const NO_DATE_ITEMS: GroupableAssignedItem[] = [
  baseCopy({
    id: "no-date-1",
    item: {
      id: "i-no-date",
      name: "VIP credential",
      category: "Credential",
      description: "Backstage access",
      icon: "key",
      color: "#5E6AD2",
    },
    eventDate: null,
  }),
];

const MISSING_META_ITEMS: GroupableAssignedItem[] = [
  baseCopy({
    id: "missing-meta-1",
    item: {
      id: "i-missing-meta",
      name: "Uncategorized access",
      category: "",
      description: null,
      icon: null,
      color: null,
    },
  }),
];

const meta = {
  title: "Dashboard/Attendees/AssignedItems/ItemsTab",
  component: AssignedItemsTab,
  args: {
    assignedItems: MOCK_ASSIGNED_ITEMS,
    eligibleItems: MOCK_ELIGIBLE_ITEMS,
    eventDates: MOCK_EVENT_DATES,
    timezone: MOCK_TIMEZONE,
    capabilities: FULL_CAPABILITIES,
    approvalEnabled: true,
    canManage: true,
    attendeeName: "Lina Brandt",
    attendeeDisplayId: "AT-1248",
    onAssign: fn(),
    onVariantQuantityChange: fn(async () => undefined),
    onApproveVariant: fn(),
    onDeclineVariant: fn(),
    onRevokeVariant: fn(),
    onRevokeGroup: fn(),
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
    await expect(canvas.getByText("Backstage Wristband")).toBeInTheDocument();
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    await expect(canvas.getByText(/accreditation types/i)).toBeInTheDocument();
    await expect(canvas.queryAllByText("Meal voucher")).toHaveLength(1);
  },
};

export const ExpandedGroup: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      first(canvas.getAllByRole("button", { name: /meal voucher/i })),
    );
    await expect(canvas.getByText("Sat Jun 20")).toBeInTheDocument();
    await expect(canvas.getByText("Sun Jun 21")).toBeInTheDocument();
  },
};

export const MixedStatus: Story = {
  args: {
    assignedItems: MOCK_APPROVAL_ITEMS,
    capabilities: APPROVAL_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText("Mixed status").length).toBeGreaterThan(0);
  },
};

export const ContextBlockWithMultipleStatuses: Story = {
  args: {
    assignedItems: MOCK_APPROVAL_ITEMS,
    capabilities: APPROVAL_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas }) => {
    await userEvent.click(
      first(canvas.getAllByRole("button", { name: /weekend ticket/i })),
    );
    await expect(canvas.getByText("Weekend")).toBeInTheDocument();
    await expect(canvas.getAllByText("Approved").length).toBeGreaterThan(0);
    await expect(canvas.getAllByText("Pending review").length).toBeGreaterThan(
      0,
    );
  },
};

export const InlineSaving: Story = {
  args: {
    onVariantQuantityChange: fn(async () => {
      await new Promise(() => undefined);
    }),
  },
  play: async ({ canvas }) => {
    await userEvent.click(
      first(canvas.getAllByRole("button", { name: /vip wristband/i })),
    );
    await userEvent.click(first(canvas.getAllByLabelText("Increase quantity")));
    await expect(await canvas.findByText("Saving…")).toBeInTheDocument();
  },
};

export const InlineError: Story = {
  args: {
    onVariantQuantityChange: fn(async () => {
      throw new Error(
        "Cannot reduce below 3 because 3 units are already issued.",
      );
    }),
  },
  play: async ({ canvas }) => {
    await userEvent.click(
      first(canvas.getAllByRole("button", { name: /vip wristband/i })),
    );
    await userEvent.click(first(canvas.getAllByLabelText("Increase quantity")));
    await expect(
      await canvas.findByText(
        "Cannot reduce below 3 because 3 units are already issued.",
        undefined,
        { timeout: 1200 },
      ),
    ).toBeInTheDocument();
  },
};

export const AssignSheet: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Assign" }));
    await expect(
      await screen.findByRole("heading", { name: "Assign item" }),
    ).toBeInTheDocument();
  },
};

export const EditAllocationsSheet: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: /more actions for Meal voucher/i,
      }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Edit allocations" }),
    );
    await expect(
      await screen.findByRole("heading", { name: "Meal voucher allocations" }),
    ).toBeInTheDocument();
  },
};

export const DetailsSheet: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /view Meal voucher details/i }),
    );
    await expect(
      await screen.findByText("Assignment records"),
    ).toBeInTheDocument();
  },
};

export const EmptyState: Story = {
  args: { assignedItems: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Assign item" }),
    ).toBeInTheDocument();
  },
};

export const NoFilterResults: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search assigned items…" }),
      "does-not-match",
    );
    await expect(
      first(canvas.getAllByText("No matching assigned items")),
    ).toBeInTheDocument();
  },
};

export const DeclinedOnlyGroup: Story = {
  args: {
    assignedItems: DECLINED_ONLY,
    capabilities: PRODUCTION_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Declined wristband")).toBeInTheDocument();
    await expect(canvas.getAllByText("Declined").length).toBeGreaterThan(0);
  },
};

export const NoDateContextItem: Story = {
  args: {
    assignedItems: NO_DATE_ITEMS,
    capabilities: PRODUCTION_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas }) => {
    await userEvent.click(
      first(canvas.getAllByRole("button", { name: /vip credential/i })),
    );
    await expect(canvas.getByText("No date")).toBeInTheDocument();
  },
};

export const MissingCategoryDescription: Story = {
  args: {
    assignedItems: MISSING_META_ITEMS,
    capabilities: PRODUCTION_CAPABILITIES,
    approvalEnabled: false,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Uncategorized access")).toBeInTheDocument();
  },
};

export const FilteredNestedMatch: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search assigned items…" }),
      "Sun Jun 21",
    );
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    await expect(canvas.queryByText("Backstage Wristband")).toBeNull();
  },
};

export const MobileNarrowWidth: Story = {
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
