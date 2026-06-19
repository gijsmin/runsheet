import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import type { CheckInRowView } from "../lib/types";
import { CheckInAttendeeRow } from "./check-in-attendee-row";

const base: CheckInRowView = {
  id: "a1",
  displayId: "CRW-21",
  name: "Noah Jansen",
  guestlistName: "Crew",
  guestlistColor: "#5E6AD2",
  status: "APPROVED",
  checkedIn: false,
  checkedInAt: null,
  attendingActiveDate: true,
  muted: false,
  items: { assigned: 3, issued: 0, issuable: 3 },
  remarkCount: 0,
};

const meta = {
  title: "Dashboard/CheckIn/CheckInAttendeeRow",
  component: CheckInAttendeeRow,
  args: {
    row: base,
    selected: false,
    single: false,
    timezone: "UTC",
    activeDateLabel: "Show Day 2",
    onSelect: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[24rem] max-w-full overflow-hidden rounded-lg border border-border-1 bg-surface-2">
        <Story />
      </div>
    ),
  ],
  parameters: { app: { route: "/demo/events/x/check-in" }, layout: "centered" },
} satisfies Meta<typeof CheckInAttendeeRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotCheckedIn: Story = {};

export const Selected: Story = {
  args: { selected: true, row: { ...base, remarkCount: 2 } },
};

export const CheckedIn: Story = {
  args: {
    row: {
      ...base,
      checkedIn: true,
      checkedInAt: "2026-06-20T08:10:00Z",
      items: { assigned: 3, issued: 3, issuable: 0 },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/in 08:10/i)).toBeVisible();
  },
};

export const Pending: Story = {
  args: { row: { ...base, status: "PENDING" } },
};

export const OffActiveDate: Story = {
  args: { row: { ...base, attendingActiveDate: false, muted: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/not attending show day 2/i)).toBeVisible();
  },
};

export const Declined: Story = {
  args: { row: { ...base, status: "DECLINED", muted: true } },
};

/** A different guestlist accent, and the brand fallback when no color is set. */
export const GuestlistColors: Story = {
  args: {
    row: {
      ...base,
      name: "Sophie Bakker",
      displayId: "ART-19",
      guestlistName: "Artists",
      guestlistColor: "#E0556B",
    },
  },
};

export const GuestlistColorFallback: Story = {
  args: { row: { ...base, guestlistColor: null } },
};
