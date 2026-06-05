import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn } from "storybook/test";
import {
  type AssignmentDateOption,
  AssignmentDateQuantities,
} from "@/modules/attendees/components/assigned-items/assignment-date-quantities";

const TWO_DATES: AssignmentDateOption[] = [
  { id: "d1", label: "Fri 21 Jun", weekday: "FRI", dayLabel: "21 Jun" },
  { id: "d2", label: "Sun 23 Jun", weekday: "SUN", dayLabel: "23 Jun" },
];

const MANY_DATES: AssignmentDateOption[] = Array.from(
  { length: 9 },
  (_, index) => ({
    id: `d${index}`,
    label: `Day ${index + 1}`,
    weekday: ["FRI", "SAT", "SUN"][index % 3] ?? "MON",
    dayLabel: `${10 + index} Jun`,
  }),
);

/** Controlled harness so the per-date quantities are interactive. */
const Harness = ({ dates }: { dates: AssignmentDateOption[] }) => {
  const [value, setValue] = useState<Record<string, number>>({});
  return (
    <AssignmentDateQuantities
      dates={dates}
      uniformQuantity={1}
      value={value}
      onChange={setValue}
    />
  );
};

const meta = {
  title: "Dashboard/Attendees/AssignedItems/AssignmentDateQuantities",
  component: AssignmentDateQuantities,
  // Stories drive a controlled `Harness` via `render`; these args only satisfy
  // the component's required props at the type level.
  args: {
    dates: TWO_DATES,
    uniformQuantity: 1,
    value: {},
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(28rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof AssignmentDateQuantities>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Bordered per-date rows (weekday · day + stepper) closed by a total row. */
export const Rows: Story = {
  render: () => <Harness dates={TWO_DATES} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("21 Jun")).toBeInTheDocument();
    await expect(canvas.getByText("23 Jun")).toBeInTheDocument();
    await expect(canvas.getByText("2 dates")).toBeInTheDocument();
    await expect(canvas.getByText("2 total")).toBeInTheDocument();
  },
};

/** Many dates — the rows stay height-constrained and scroll. */
export const ManyDates: Story = {
  render: () => <Harness dates={MANY_DATES} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("9 dates")).toBeInTheDocument();
    await expect(canvas.getByText("9 total")).toBeInTheDocument();
  },
};
