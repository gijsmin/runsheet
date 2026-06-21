import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type { CheckInItemRowView } from "../lib/check-in-items";
import { CheckInItemRow } from "./check-in-item-row";

const base: CheckInItemRowView = {
  groupKey: "i1",
  itemId: "i1",
  name: "VIP wristband",
  icon: "wristband",
  color: "#5E6AD2",
  scope: "event-level",
  assigned: 1,
  issued: 0,
  issuable: 1,
  pending: 0,
  revoked: 0,
  issuableRecordIds: ["c1"],
  issuedRecordIds: [],
};

const meta = {
  title: "Dashboard/CheckIn/CheckInItemRow",
  component: CheckInItemRow,
  args: {
    row: base,
    single: false,
    activeDateLabel: "Show Day 2",
    canIssue: true,
    busy: false,
    onIssue: fn(),
    onUndo: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[30rem] max-w-full overflow-hidden rounded-lg border border-border-1 bg-background">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/x/check-in" },
    layout: "centered",
  },
} satisfies Meta<typeof CheckInItemRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Approved, not-yet-issued: a primary Issue action and the event-level scope pill. */
export const Issuable: Story = {
  play: async ({ canvas, args }) => {
    const button = canvas.getByRole("button", { name: /^issue$/i });
    await expect(button).toBeEnabled();
    await expect(canvas.getByText(/event-level/i)).toBeVisible();
    await userEvent.click(button);
    await expect(args.onIssue).toHaveBeenCalledWith(["c1"]);
  },
};

/** Many issuable copies surface the quantity stepper next to a counted Issue. */
export const IssuableMany: Story = {
  args: {
    row: {
      ...base,
      assigned: 3,
      issuable: 3,
      issuableRecordIds: ["c1", "c2", "c3"],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /decrease quantity/i }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: /issue 1/i }),
    ).toBeVisible();
  },
};

/** Date-scoped allocation shows the "{date} only" scope pill. */
export const ActiveDateScope: Story = {
  args: { row: { ...base, scope: "active-date", name: "Meal voucher" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/show day 2 only/i)).toBeVisible();
  },
};

/** Fully issued: calm green row with an Undo affordance. */
export const FullyIssued: Story = {
  args: {
    row: {
      ...base,
      assigned: 2,
      issued: 2,
      issuable: 0,
      issuableRecordIds: [],
      issuedRecordIds: ["c1", "c2"],
    },
  },
  play: async ({ canvas, args }) => {
    const undo = canvas.getByRole("button", { name: /undo/i });
    await userEvent.click(undo);
    await expect(args.onUndo).toHaveBeenCalledWith(["c1", "c2"]);
  },
};

/** Partly issued: progress label, an Issue for the rest, and an undo. */
export const PartlyIssued: Story = {
  args: {
    row: {
      ...base,
      assigned: 2,
      issued: 1,
      issuable: 1,
      issuableRecordIds: ["c2"],
      issuedRecordIds: ["c1"],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/1 of 2 issued/i)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /^issue$/i }),
    ).toBeVisible();
  },
};

/** Item-level pending: locked with the reason, even though the attendee may be approved. */
export const PendingLocked: Story = {
  args: {
    row: {
      ...base,
      name: "Crew wristband",
      assigned: 1,
      issuable: 0,
      pending: 1,
      issuableRecordIds: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^locked$/i)).toBeVisible();
    await expect(canvas.getByText(/pending approval/i)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^issue$/i })).toBeNull();
  },
};

/** Revoked copies surface as a locked row with a "Revoked" reason. */
export const RevokedLocked: Story = {
  args: {
    row: {
      ...base,
      name: "Backstage credential",
      assigned: 0,
      issuable: 0,
      revoked: 1,
      issuableRecordIds: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^locked$/i)).toBeVisible();
    await expect(canvas.getByText(/revoked/i)).toBeVisible();
  },
};

/** Without the issue permission an otherwise-issuable row reads as locked. */
export const NoPermissionLocked: Story = {
  args: { canIssue: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^locked$/i)).toBeVisible();
    await expect(canvas.getByText(/no issue permission/i)).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^issue$/i })).toBeNull();
  },
};
