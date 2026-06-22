import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Slider } from "./slider";

const meta = {
  title: "UI/Primitives/Slider",
  component: Slider,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Slider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <div className="w-64">
      <Slider defaultValue={[720]} min={320} max={1200} step={10} />
    </div>
  ),
};

/** Mirrors the template "Card radius" / "Content width" control: a slider with a value readout. */
export const WithValueReadout: Story = {
  render: () => {
    const [value, setValue] = useState(12);
    return (
      <div className="flex w-64 items-center gap-3">
        <Slider
          aria-label="Card radius"
          value={[value]}
          min={0}
          max={48}
          onValueChange={(next) =>
            setValue(Array.isArray(next) ? (next[0] ?? 0) : next)
          }
        />
        <span className="w-12 shrink-0 text-right font-mono text-text-3 text-xs">
          {value}px
        </span>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const thumb = canvas.getByRole("slider");
    thumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByText("13px")).toBeInTheDocument();
  },
};

export const Disabled: Story = {
  render: () => (
    <div className="w-64">
      <Slider defaultValue={[12]} min={0} max={48} disabled />
    </div>
  ),
};
