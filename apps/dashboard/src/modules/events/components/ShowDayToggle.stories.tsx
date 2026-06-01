import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { ShowDayToggle } from "@/modules/events/components/show-day-toggle";

type HarnessProps = {
  value: boolean;
  disabled?: boolean | undefined;
  onChange: (value: boolean) => void;
};

const ShowDayToggleHarness = ({ value, disabled, onChange }: HarnessProps) => {
  const [current, setCurrent] = useState(value);
  return (
    <ShowDayToggle
      value={current}
      disabled={disabled}
      onChange={(next) => {
        setCurrent(next);
        onChange(next);
      }}
    />
  );
};

const meta = {
  title: "Dashboard/Events/ShowDayToggle",
  component: ShowDayToggle,
  render: (args) => <ShowDayToggleHarness {...args} />,
  args: {
    value: false,
    onChange: fn(),
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ShowDayToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: /show day/i });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  },
};

export const On: Story = {
  args: {
    value: true,
  },
};

export const Disabled: Story = {
  args: {
    value: true,
    disabled: true,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: /show day/i });
    await userEvent.click(toggle);
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};
