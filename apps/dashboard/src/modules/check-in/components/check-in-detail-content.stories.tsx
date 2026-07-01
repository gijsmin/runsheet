import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { CheckInDetailData } from "../lib/check-in-detail-model";
import { buildCheckInItems } from "../lib/check-in-items";
import { deriveCheckInState } from "../lib/check-in-status";
import type { CheckInAttendeeStatus } from "../lib/types";
import { CheckInDetailContent } from "./check-in-detail-content";

const TZ = "Europe/Amsterdam";
const DAY_2 = "d2";

const itemRecords = (issuedFirst: boolean) => [
  {
    id: "c1",
    status: "APPROVED" as const,
    item: {
      id: "i1",
      name: "Crew wristband",
      icon: "wristband",
      color: "#5E6AD2",
    },
    eventDate: null,
    issuedAt: issuedFirst ? "2026-06-20T08:05:00Z" : null,
  },
  {
    id: "c2",
    status: "APPROVED" as const,
    item: { id: "i2", name: "Meal voucher", icon: "meal", color: "#E0A14F" },
    eventDate: { id: DAY_2, startsAt: "2026-06-20T09:00:00Z" },
    issuedAt: null,
  },
  {
    id: "c3",
    status: "APPROVED" as const,
    item: { id: "i2", name: "Meal voucher", icon: "meal", color: "#E0A14F" },
    eventDate: { id: DAY_2, startsAt: "2026-06-20T09:00:00Z" },
    issuedAt: null,
  },
];

/** Mixed: an event-level APPROVED (issuable) copy + a PENDING ("Approve & issue") copy. */
const mixedItemRecords: Parameters<typeof buildCheckInItems>[0] = [
  {
    id: "c1",
    status: "APPROVED",
    item: {
      id: "i1",
      name: "Crew wristband",
      icon: "wristband",
      color: "#5E6AD2",
    },
    eventDate: null,
    issuedAt: null,
  },
  {
    id: "c2",
    status: "PENDING",
    item: { id: "i2", name: "Radio handset", icon: "radio" },
    eventDate: { id: DAY_2, startsAt: "2026-06-20T09:00:00Z" },
    issuedAt: null,
  },
];

/** An approved (issuable) copy alongside a revoked copy that locks its own row. */
const revokedItemRecords: Parameters<typeof buildCheckInItems>[0] = [
  {
    id: "c1",
    status: "APPROVED",
    item: { id: "i1", name: "VIP wristband", icon: "wristband" },
    eventDate: null,
    issuedAt: null,
  },
  {
    id: "c2",
    status: "REVOKED",
    item: { id: "i2", name: "Backstage credential", icon: "lanyard" },
    eventDate: null,
    issuedAt: null,
  },
];

/** Eligible items offered by the inline "Add extra item" picker. */
const ITEMS: readonly AssignableItemOption[] = [
  {
    id: "x1",
    name: "Drink token",
    icon: "drink",
    supportsDates: false,
    dates: [],
  },
  {
    id: "x2",
    name: "Parking pass",
    icon: "parking",
    supportsDates: false,
    dates: [],
  },
  {
    id: "x3",
    name: "Meal voucher",
    icon: "meal",
    supportsDates: true,
    dates: [{ id: DAY_2, label: "Show Day 2" }],
  },
];

const makeData = (overrides: {
  status?: CheckInAttendeeStatus;
  checkedInAt?: string | null;
  attending?: boolean;
  canApprove?: boolean;
  single?: boolean;
  records?: Parameters<typeof buildCheckInItems>[0];
}): CheckInDetailData => {
  const status = overrides.status ?? "APPROVED";
  const attending = overrides.attending ?? true;
  const checkedInAt = overrides.checkedInAt ?? null;
  const single = overrides.single ?? false;
  const items = buildCheckInItems(
    overrides.records ?? itemRecords(checkedInAt !== null),
    { activeDateId: single ? null : DAY_2, single },
  );
  return {
    attendee: {
      id: "a1",
      name: "Noah Jansen",
      displayId: "CRW-21",
      guestlistName: "Crew",
      guestlistColor: "#5E6AD2",
      status,
    },
    detail: deriveCheckInState({
      status,
      checkedIn: checkedInAt !== null,
      checkedInAt,
      attendingActiveDate: attending,
      single,
      issuableCount: items.issuableTotal,
      permissions: {
        canApprove: overrides.canApprove ?? true,
        canIssueItems: true,
      },
    }),
    single,
    activeDateId: single ? null : DAY_2,
    activeDateLabel: "Show Day 2",
    timezone: TZ,
    dateCards: single
      ? []
      : [
          {
            id: "d1",
            label: "Show Day 1",
            attending: true,
            checkedInAt: null,
            isActive: false,
          },
          {
            id: DAY_2,
            label: "Show Day 2",
            attending,
            checkedInAt,
            isActive: true,
          },
        ],
    items,
    remarks: [
      {
        id: "r1",
        author: "Prod. office",
        role: "Production",
        time: "07:55",
        body: "Backstage credential under review by production.",
      },
    ],
    related: [
      {
        id: "a2",
        name: "Priya Nair",
        guestlistName: "Crew",
        displayId: "CRW-44",
        checkedIn: true,
        checkedInAt: "2026-06-20T07:42:00Z",
        attendingActiveDate: true,
      },
    ],
    info: {
      fields: [
        { label: "Email", value: "noah@stagehands.co" },
        { label: "Guestlist", value: "Crew" },
        { label: "Dates", value: "Fri 19, Sat 20" },
      ],
      overflowFields: [{ label: "Access", value: "Backstage A" }],
    },
    counts: {
      issued: items.rows.reduce((n, r) => n + r.issued, 0),
      assigned: 3,
      remarkCount: 1,
      relatedCount: 1,
    },
    eligibleItems: ITEMS,
  };
};

const PERMISSIONS = {
  canIssue: true,
  canAddRemark: true,
  canAssign: true,
  canApproveItems: true,
  canPerform: true,
  canUndo: true,
};

const actions = () => ({
  itemsBusy: false,
  remarkBusy: false,
  assignBusy: false,
  actionBusy: false,
  onApproveAndIssue: fn(),
  onUndoIssue: fn(),
  onAddRemark: fn(async () => true),
  onAssign: fn(async () => true),
  onOpenDetail: fn(),
  onSelectRelated: fn(),
  onCheckIn: fn(),
  onUndoCheckIn: fn(),
  onApproveAndCheckIn: fn(),
});

const meta = {
  title: "Dashboard/CheckIn/CheckInDetailContent",
  component: CheckInDetailContent,
  args: { permissions: PERMISSIONS, actions: actions() },
  decorators: [
    (Story) => (
      <div className="flex h-[44rem] min-h-0 w-[49rem] max-w-full flex-col">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/x/check-in" },
    layout: "fullscreen",
    viewport: { defaultViewport: "desktopLg" },
  },
} satisfies Meta<typeof CheckInDetailContent>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Approved attendee, not yet checked in, with a partially-issuable item set. */
export const Default: Story = { args: { data: makeData({}) } };

/**
 * Pending attendee: check-in needs approval first ("Approve & check in"),
 * surfaced as an "Approval pending" warning — NOT a hard lock. Item issuing
 * follows each item's own status: the approved copy issues directly, and the
 * item-level PENDING copy is fulfillable in one tap via "Approve & issue".
 */
export const PendingApproval: Story = {
  args: { data: makeData({ status: "PENDING", records: mixedItemRecords }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Approval pending")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /approve & check in/i }),
    ).toBeEnabled();
    // The APPROVED copy is directly issuable…
    await expect(
      canvas.getByRole("button", { name: /^issue$/i }),
    ).toBeEnabled();
    // …and the item-level PENDING copy offers "Approve & issue" (no hard lock).
    await expect(
      canvas.getAllByRole("button", { name: /approve & issue/i }).length,
    ).toBeGreaterThan(0);
  },
};

/**
 * Pending item without item.approve: the approved copy still issues, but the
 * pending copy shows a disabled "Pending approval" + helper — never a bare lock.
 */
export const PendingItemNeedsApproval: Story = {
  args: {
    permissions: { ...PERMISSIONS, canApproveItems: false },
    data: makeData({ records: mixedItemRecords }),
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /^issue$/i }),
    ).toBeEnabled();
    await expect(
      canvas.getByText(/approval required before issuing/i),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: /approve & issue/i }),
    ).toBeNull();
  },
};

/** "Issue all available" folds pending copies in as "Approve & issue all" for an approver. */
export const ApproveAndIssueAll: Story = {
  args: { data: makeData({ records: mixedItemRecords }) },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /approve & issue all available/i }),
    ).toBeEnabled();
  },
};

/** Single-date event: no date selector/cards; the action reads simply "Check in". */
export const SingleDate: Story = {
  args: { data: makeData({ single: true }) },
};

/** Checked in: calm status bar with undo. */
export const CheckedIn: Story = {
  args: { data: makeData({ checkedInAt: "2026-06-20T08:10:00Z" }) },
  play: async ({ canvas }) => {
    // Both the header summary and the action bar read "Checked in at 08:10",
    // so assert at least one match (getAllByText throws when there are none).
    await expect(canvas.getAllByText(/checked in at/i)).not.toHaveLength(0);
  },
};

/** Off the active date (multi-date): warned, with a secondary "Check in anyway". */
export const OffActiveDate: Story = {
  args: { data: makeData({ attending: false }) },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /check in anyway/i }),
    ).toBeVisible();
  },
};

/** The remark composer reveals on demand. */
export const AddRemark: Story = {
  args: { data: makeData({}) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /add remark/i }));
    await expect(
      canvas.getByPlaceholderText(/add a remark for the team/i),
    ).toBeVisible();
  },
};

/** Mobile width. */
export const Mobile: Story = {
  args: { data: makeData({}) },
  parameters: { viewport: { defaultViewport: "mobileSm" } },
  decorators: [
    (Story) => (
      <div className="flex h-[44rem] min-h-0 w-full flex-col">
        <Story />
      </div>
    ),
  ],
};

/** Mobile: a pending-but-issuable item offers "Approve & issue" in the sheet. */
export const MobilePendingApproveAndIssue: Story = {
  args: { data: makeData({ records: mixedItemRecords }) },
  parameters: { viewport: { defaultViewport: "mobileSm" } },
  decorators: [
    (Story) => (
      <div className="flex h-[44rem] min-h-0 w-full flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    await expect(
      canvas.getAllByRole("button", { name: /approve & issue/i }).length,
    ).toBeGreaterThan(0);
  },
};

/** "Add extra item" swaps the bottom action row for the inline assign row. */
export const AddExtraItem: Story = {
  args: { data: makeData({}) },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /add extra item/i }),
    );
    await expect(canvas.getByRole("combobox")).toBeVisible();
    // Assign stays disabled until an item is picked.
    await expect(
      canvas.getByRole("button", { name: /^assign$/i }),
    ).toBeDisabled();
  },
};

/** A revoked copy surfaces as its own locked row beside the issuable one. */
export const RevokedItem: Story = {
  args: { data: makeData({ records: revokedItemRecords }) },
  play: async ({ canvas }) => {
    // The approved copy stays issuable…
    await expect(
      canvas.getByRole("button", { name: /^issue$/i }),
    ).toBeEnabled();
    // …while the revoked copy is locked with its specific reason.
    await expect(canvas.getByText(/revoked/i)).toBeVisible();
  },
};
