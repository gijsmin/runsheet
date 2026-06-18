import type { Meta, StoryObj } from "@storybook/react-vite";
import type { DateRange } from "react-day-picker";
import { Calendar } from "./calendar";

const meta = {
  title: "UI/Primitives/Calendar",
  component: Calendar,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Calendar>;

export default meta;

type Story = StoryObj<typeof meta>;

const showDate = new Date(2026, 2, 12);

export const SingleDate: Story = {
  render: () => (
    <Calendar
      mode="single"
      defaultMonth={showDate}
      selected={showDate}
      className="rounded-md border"
    />
  ),
};

const rangeStart = new Date(2026, 2, 10);
const eventRange: DateRange = {
  from: rangeStart,
  to: new Date(2026, 2, 14),
};

export const DateRangeSelection: Story = {
  render: () => (
    <Calendar
      mode="range"
      defaultMonth={rangeStart}
      selected={eventRange}
      numberOfMonths={2}
      className="rounded-md border"
    />
  ),
};
