import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { buildCheckInItems } from "../lib/check-in-items";
import { deriveCheckInState } from "../lib/check-in-status";
import type { CheckInAttendeeStatus } from "../lib/types";
import {
  type CheckInDetailData,
  CheckInDetailContent,
} from "./check-in-detail-content";

const TZ = "Europe/Amsterdam";
const DAY_2 = "d2";

const itemRecords = (issuedFirst: boolean) => [
  {
    id: "c1",
    status: "APPROVED" as const,
    item: { id: "i1", name: "Crew wristband", icon: "wristband" },
    eventDate: null,
    issuedAt: issuedFirst ? "2026-06-20T08:05:00Z" : null,
  },
  {
    id: "c2",
    status: "APPROVED" as const,
    item: { id: "i2", name: "Meal voucher", icon: "meal" },
    eventDate: { id: DAY_2, startsAt: "2026-06-20T09:00:00Z" },
    issuedAt: null,
  },
  {
    id: "c3",
    status: "APPROVED" as const,
    item: { id: "i2", name: "Meal voucher", icon: "meal" },
    eventDate: { id: DAY_2, startsAt: "2026-06-20T09:00:00Z" },
    issuedAt: null,
  },
];

const makeData = (overrides: {
  status?: CheckInAttendeeStatus;
  checkedInAt?: string | null;
  attending?: boolean;
  canApprove?: boolean;
}): CheckInDetailData => {
  const status = overrides.status ?? "APPROVED";
  const attending = overrides.attending ?? true;
  const checkedInAt = overrides.checkedInAt ?? null;
  const items = buildCheckInItems(itemRecords(checkedInAt !== null), {
    activeDateId: DAY_2,
    single: false,
  });
  return {
    attendee: {
      id: "a1",
      name: "Noah Jansen",
      displayId: "CRW-21",
      guestlistName: "Crew",
      status,
    },
    detail: deriveCheckInState({
      status,
      checkedIn: checkedInAt !== null,
      checkedInAt,
      attendingActiveDate: attending,
      single: false,
      issuableCount: items.issuableTotal,
      permissions: {
        canApprove: overrides.canApprove ?? true,
        canIssueItems: true,
      },
    }),
    single: false,
    activeDateId: DAY_2,
    activeDateLabel: "Show Day 2",
    timezone: TZ,
    dateCards: [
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
    eligibleItems: [],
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
  onIssue: fn(),
  onUndoIssue: fn(),
  onIssueAll: fn(),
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
      <div className="flex h-[44rem] min-h-0 w-[40rem] max-w-full flex-col">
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

/** Pending: blocked from a normal check-in; offers "Approve & check in". */
export const PendingApproval: Story = {
  args: { data: makeData({ status: "PENDING" }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Approval required")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /approve & check in/i }),
    ).toBeEnabled();
  },
};

/** Checked in: calm status bar with undo. */
export const CheckedIn: Story = {
  args: { data: makeData({ checkedInAt: "2026-06-20T08:10:00Z" }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/checked in at/i)).toBeVisible();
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
