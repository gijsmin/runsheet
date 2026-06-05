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

/** Controlled harness so the toggle + per-date quantities are interactive. */
const Harness = ({
  dates,
  startCustomized = false,
}: {
  dates: AssignmentDateOption[];
  startCustomized?: boolean;
}) => {
  const [customized, setCustomized] = useState(startCustomized);
  const [value, setValue] = useState<Record<string, number>>({});
  return (
    <AssignmentDateQuantities
      dates={dates}
      uniformQuantity={1}
      value={value}
      customized={customized}
      onCustomizedChange={setCustomized}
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
    customized: false,
    onCustomizedChange: fn(),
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

/** Off by default — only the toggle shows; the uniform quantity applies. */
export const Collapsed: Story = {
  render: () => <Harness dates={TWO_DATES} />,
  play: async ({ canvas }) => {
    const toggle = canvas.getByRole("checkbox", {
      name: /customize quantities per date/i,
    });
    await expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    await expect(toggle).toBeChecked();
  },
};

/** Expanded — one quantity input per selected date. */
export const Customized: Story = {
  render: () => <Harness dates={TWO_DATES} startCustomized />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Sat Jun 20")).toBeInTheDocument();
    await expect(canvas.getByText("Sun Jun 21")).toBeInTheDocument();
  },
};

/** Many dates — a filter narrows the per-date list so it never becomes a wall. */
export const ManyDatesFilter: Story = {
  render: () => <Harness dates={MANY_DATES} startCustomized />,
  play: async ({ canvas }) => {
    const filter = canvas.getByPlaceholderText(/filter dates/i);
    await userEvent.type(filter, "Day 3");
    await expect(canvas.getByText(/Day 3/)).toBeInTheDocument();
    await expect(canvas.queryByText(/Day 1 /)).not.toBeInTheDocument();
  },
};
