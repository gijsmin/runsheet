import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateItemsSection } from "@/modules/events/create-event/components/event-create-items-section";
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
  title: "Dashboard/Events/CreateEvent/EventCreateItemsSection",
  component: EventCreateItemsSection,
  args: {
    dates,
    guestlists,
    rows: [],
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] px-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof EventCreateItemsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithItems: Story = {
  args: {
    rows: [
      buildItemRow({
        id: "item-ticket",
        name: "General ticket",
        category: "ACCESS",
        icon: "ticket",
        dateRowIds: ["date-show"],
      }),
      buildItemRow({
        id: "item-meal",
        name: "Meal voucher",
        category: "VOUCHER",
        icon: "utensils",
        dateRowIds: ["date-load-in", "date-show"],
      }),
      buildItemRow({
        id: "item-merch",
        name: "Tour shirt",
        category: "MERCH",
        icon: "shirt",
        appliesToMode: "NOT_DATE_SPECIFIC",
        dateRowIds: [],
        guestlistRowIds: ["guestlist-crew"],
      }),
    ],
  },
};

export const NoDatesYet: Story = {
  args: {
    dates: [],
    rows: [
      buildItemRow({
        id: "item-merch",
        name: "Tour shirt",
        category: "MERCH",
        icon: "shirt",
        appliesToMode: "NOT_DATE_SPECIFIC",
        dateRowIds: [],
      }),
    ],
  },
};
