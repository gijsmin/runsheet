import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import {
  type AssignmentDateOption,
  AssignmentDateQuantities,
} from "@/modules/attendees/components/assigned-items/assignment-date-quantities";

const TWO_DATES: AssignmentDateOption[] = [
  { id: "d1", label: "Sat Jun 20" },
  { id: "d2", label: "Sun Jun 21" },
];

const MANY_DATES: AssignmentDateOption[] = Array.from(
  { length: 9 },
  (_, index) => ({
    id: `d${index}`,
    label: `Day ${index + 1} · Jun ${10 + index}`,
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
      <div className="w-[min(24rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof AssignmentDateQuantities>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Compact per-date rows — one quantity input per selected date (no card). */
export const Rows: Story = {
  render: () => <Harness dates={TWO_DATES} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Sat Jun 20")).toBeInTheDocument();
    await expect(canvas.getByText("Sun Jun 21")).toBeInTheDocument();
  },
};

/** Many dates — a filter narrows the per-date rows so they never become a wall. */
export const ManyDatesFilter: Story = {
  render: () => <Harness dates={MANY_DATES} />,
  play: async ({ canvas }) => {
    const filter = canvas.getByPlaceholderText(/filter dates/i);
    await userEvent.type(filter, "Day 3");
    await expect(canvas.getByText(/Day 3/)).toBeInTheDocument();
    await expect(canvas.queryByText(/Day 1 /)).not.toBeInTheDocument();
  },
};
