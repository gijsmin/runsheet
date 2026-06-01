import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateDatesSection } from "@/modules/events/create-event/components/event-create-dates-section";
import { buildDateRow } from "@/modules/events/create-event/test-builders";

const baseRows = [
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
  buildDateRow({
    id: "date-load-out",
    name: "Load-out",
    startsAt: new Date("2026-06-02T08:00:00Z"),
    endsAt: new Date("2026-06-02T14:00:00Z"),
    isShowDay: false,
  }),
];

const meta = {
  title: "Dashboard/Events/CreateEvent/EventCreateDatesSection",
  component: EventCreateDatesSection,
  args: {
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
} satisfies Meta<typeof EventCreateDatesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const SingleShowDay: Story = {
  args: {
    rows: [baseRows[1] ?? buildDateRow()],
  },
};

export const MultipleRows: Story = {
  args: {
    rows: baseRows,
  },
};

export const WithOverlap: Story = {
  args: {
    rows: [
      baseRows[0] ?? buildDateRow(),
      buildDateRow({
        id: "date-rehearsal",
        name: "Rehearsal",
        startsAt: new Date("2026-05-31T14:00:00Z"),
        endsAt: new Date("2026-05-31T20:00:00Z"),
        isShowDay: false,
      }),
    ],
  },
};
