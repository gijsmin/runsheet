import type { Meta, StoryContext, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  DatePicker,
  type DatePickerRangeProps,
  type DatePickerSingleProps,
} from "./datepicker";

const selectedDate = new Date("2026-05-25T10:30:00.000Z");
const rangeStart = new Date("2026-06-12T16:00:00.000Z");
const rangeEnd = new Date("2026-06-14T22:00:00.000Z");

const SingleDatePickerStory = ({
  onValueChange,
  value,
  ...props
}: DatePickerSingleProps) => {
  const [currentValue, setCurrentValue] = useState(value);

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  return (
    <DatePicker
      {...props}
      value={currentValue}
      onValueChange={(nextValue: Date | undefined) => {
        setCurrentValue(nextValue);
        onValueChange(nextValue);
      }}
    />
  );
};

const RangeDatePickerStory = ({
  onValueChange,
  value,
  ...props
}: DatePickerRangeProps) => {
  const [currentValue, setCurrentValue] = useState(value);

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  return (
    <DatePicker
      {...props}
      value={currentValue}
      onValueChange={(nextValue: DatePickerRangeProps["value"]) => {
        setCurrentValue(nextValue);
        onValueChange(nextValue);
      }}
    />
  );
};

const meta = {
  title: "UI/Forms/DatePicker",
  component: DatePicker,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(22rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DatePicker>;

export default meta;

type DatePickerStoryArgs = DatePickerSingleProps | DatePickerRangeProps;
type Story = StoryObj<DatePickerStoryArgs>;
type SingleDatePickerStoryContext = StoryContext<DatePickerSingleProps>;

export const Single: Story = {
  render: (args: DatePickerSingleProps) => <SingleDatePickerStory {...args} />,
  args: {
    mode: "single",
    value: selectedDate,
    onValueChange: fn(),
  },
};

export const Empty: Story = {
  render: (args: DatePickerSingleProps) => <SingleDatePickerStory {...args} />,
  args: {
    mode: "single",
    value: undefined,
    placeholder: "Pick a date",
    calendarProps: {
      defaultMonth: selectedDate,
    },
    onValueChange: fn(),
  },
  play: async ({ canvasElement, args }: SingleDatePickerStoryContext) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /pick a date/i }));

    const page = within(document.body);
    await userEvent.click(await page.findByText("15"));

    await expect(args.onValueChange).toHaveBeenCalled();
  },
};

export const WithTime: Story = {
  render: (args: DatePickerSingleProps) => <SingleDatePickerStory {...args} />,
  args: {
    mode: "single",
    value: selectedDate,
    time: true,
    onValueChange: fn(),
  },
};

export const Range: Story = {
  render: (args: DatePickerRangeProps) => <RangeDatePickerStory {...args} />,
  args: {
    mode: "range",
    value: {
      from: rangeStart,
      to: rangeEnd,
    },
    onValueChange: fn(),
  },
};

export const RangeWithTime: Story = {
  render: (args: DatePickerRangeProps) => <RangeDatePickerStory {...args} />,
  args: {
    mode: "range",
    value: {
      from: rangeStart,
      to: rangeEnd,
    },
    time: true,
    onValueChange: fn(),
  },
};

export const Disabled: Story = {
  render: (args: DatePickerSingleProps) => <SingleDatePickerStory {...args} />,
  args: {
    mode: "single",
    value: selectedDate,
    disabled: true,
    onValueChange: fn(),
  },
};
