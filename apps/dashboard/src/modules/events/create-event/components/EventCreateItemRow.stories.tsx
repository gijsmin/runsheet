import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateItemRow } from "@/modules/events/create-event/components/event-create-item-row";
import {
  buildDateRow,
  buildGuestlistRow,
  buildItemRow,
} from "@/modules/events/create-event/test-builders";

const dates = [
  buildDateRow({
    id: "date-load-in",
    name: "Load-in",
    startsAt: new Date("2026-05-31T08:00:00Z"),
    endsAt: new Date("2026-05-31T18:00:00Z"),
    isShowDay: false,
  }),
  buildDateRow({
    id: "date-show",
    name: "Show day",
    startsAt: new Date("2026-06-01T10:00:00Z"),
    endsAt: new Date("2026-06-01T22:00:00Z"),
    isShowDay: true,
  }),
];

const guestlists = [
  buildGuestlistRow({ id: "guestlist-guests", name: "Guests" }),
  buildGuestlistRow({ id: "guestlist-crew", name: "Crew" }),
];

const meta = {
  title: "Dashboard/Events/CreateEvent/EventCreateItemRow",
  component: EventCreateItemRow,
  args: {
    row: buildItemRow({ dateRowIds: ["date-show"] }),
    dates,
    guestlists,
    onChange: fn(),
    onDuplicate: fn(),
    onRemove: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof EventCreateItemRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AccessTicket: Story = {};

export const NotDateSpecific: Story = {
  args: {
    row: buildItemRow({
      id: "item-merch",
      name: "Tour shirt",
      category: "MERCH",
      icon: "shirt",
      appliesToMode: "NOT_DATE_SPECIFIC",
      dateRowIds: [],
    }),
  },
};

export const MultipleDates: Story = {
  args: {
    row: buildItemRow({
      id: "item-meal",
      name: "Meal voucher",
      category: "VOUCHER",
      icon: "utensils",
      dateRowIds: ["date-load-in", "date-show"],
    }),
  },
};

export const LogisticsCategory: Story = {
  args: {
    row: buildItemRow({
      id: "item-parking",
      name: "Parking pass",
      category: "LOGISTICS",
      icon: "parking-circle",
      dateRowIds: ["date-show"],
    }),
  },
};

export const TargetedGuestlist: Story = {
  args: {
    row: buildItemRow({
      id: "item-crew-wristband",
      name: "Crew wristband",
      category: "ACCESS",
      icon: "badge",
      dateRowIds: ["date-show"],
      guestlistRowIds: ["guestlist-crew"],
    }),
  },
};
