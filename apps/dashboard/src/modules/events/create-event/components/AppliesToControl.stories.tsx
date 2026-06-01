import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { AppliesToControl } from "@/modules/events/create-event/components/applies-to-control";
import { buildDateRow } from "@/modules/events/create-event/test-builders";

const dates = [
  buildDateRow({
    id: "date-show",
    name: "Show day",
    startsAt: new Date("2026-06-01T10:00:00Z"),
    endsAt: new Date("2026-06-01T22:00:00Z"),
  }),
  buildDateRow({
    id: "date-load-in",
    name: "Load-in",
    startsAt: new Date("2026-05-31T08:00:00Z"),
    endsAt: new Date("2026-05-31T18:00:00Z"),
    isShowDay: false,
  }),
  buildDateRow({
    id: "date-load-out",
    name: "Load-out",
    startsAt: new Date("2026-06-02T08:00:00Z"),
    endsAt: new Date("2026-06-02T14:00:00Z"),
    isShowDay: false,
  }),
];

const meta = {
  title: "Dashboard/Events/CreateEvent/AppliesToControl",
  component: AppliesToControl,
  args: {
    dateRowIds: [],
    dates,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(20rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof AppliesToControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotDateSpecific: Story = {};

export const SingleDateSelected: Story = {
  args: {
    dateRowIds: ["date-show"],
  },
};

export const MultipleDatesSelected: Story = {
  args: {
    dateRowIds: ["date-load-in", "date-show"],
  },
};

export const NoDatesAvailable: Story = {
  args: {
    dates: [],
  },
};
