import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { fn } from "storybook/test";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";

type EventTimezoneSelectStoryProps = React.ComponentProps<
  typeof EventTimezoneSelect
>;

const StatefulEventTimezoneSelect = (args: EventTimezoneSelectStoryProps) => {
  const [value, setValue] = useState(args.value);

  useEffect(() => {
    setValue(args.value);
  }, [args.value]);

  return (
    <EventTimezoneSelect
      {...args}
      value={value}
      onValueChange={(nextValue) => {
        args.onValueChange(nextValue);
        setValue(nextValue);
      }}
    />
  );
};

const meta = {
  title: "Dashboard/Events/EventTimezoneSelect",
  component: EventTimezoneSelect,
  args: {
    id: "event-timezone",
    value: "Europe/Amsterdam",
    onValueChange: fn(),
  },
  render: (args) => <StatefulEventTimezoneSelect {...args} />,
  decorators: [
    (Story) => (
      <div className="w-[min(28rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventTimezoneSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Amsterdam: Story = {};

export const Empty: Story = {
  args: {
    value: "",
  },
};

export const Invalid: Story = {
  args: {
    ariaInvalid: true,
    ariaDescribedBy: "event-timezone-error",
  },
  render: (args) => (
    <div className="space-y-2">
      <StatefulEventTimezoneSelect {...args} />
      <p id="event-timezone-error" className="text-destructive text-xs">
        Select a valid timezone.
      </p>
    </div>
  ),
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};
