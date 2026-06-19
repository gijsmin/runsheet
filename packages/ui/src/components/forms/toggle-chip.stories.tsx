import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { ToggleChip } from "./toggle-chip";

const meta = {
  title: "UI/Forms/ToggleChip",
  component: ToggleChip,
  parameters: { layout: "centered" },
  args: {
    selected: true,
    onToggle: () => {},
    label: "Show Day 1",
    eyebrow: "THU",
  },
  render: (args) => {
    const [selected, setSelected] = useState(args.selected);
    return (
      <ToggleChip
        {...args}
        selected={selected}
        onToggle={() => {
          setSelected((s) => !s);
          args.onToggle();
        }}
      />
    );
  },
} satisfies Meta<typeof ToggleChip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Selected: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chip = canvas.getByRole("button");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute("aria-pressed", "false");
  },
};

export const Unselected: Story = {
  args: { selected: false, label: "Build-up", eyebrow: "MON" },
};

export const NoEyebrow: Story = {
  args: { selected: false, label: "All access", eyebrow: undefined },
};

export const Disabled: Story = {
  args: { disabled: true, label: "Build-off", eyebrow: "SAT" },
};

/** A row of independent toggle chips — the "Attending dates" pattern. */
export const AttendingDates: Story = {
  render: () => {
    const days = [
      { id: "mon", eyebrow: "MON", label: "Build-up" },
      { id: "thu", eyebrow: "THU", label: "Show Day 1" },
      { id: "fri", eyebrow: "FRI", label: "Show Day 2" },
      { id: "sat", eyebrow: "SAT", label: "Build-off" },
    ];
    const [selected, setSelected] = useState<ReadonlySet<string>>(
      new Set(["thu", "fri"]),
    );
    return (
      <div className="flex flex-wrap gap-2.5">
        {days.map((day) => (
          <ToggleChip
            key={day.id}
            selected={selected.has(day.id)}
            eyebrow={day.eyebrow}
            label={day.label}
            onToggle={() =>
              setSelected((prev) => {
                const next = new Set(prev);
                if (next.has(day.id)) next.delete(day.id);
                else next.add(day.id);
                return next;
              })
            }
          />
        ))}
      </div>
    );
  },
};
