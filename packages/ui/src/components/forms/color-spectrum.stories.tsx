import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useEffect, useState } from "react";
import { expect, fn, userEvent } from "storybook/test";
import { ColorSpectrum } from "./color-spectrum";

const StatefulColorSpectrum = ({
  value,
  onChange,
  ...props
}: ComponentProps<typeof ColorSpectrum>) => {
  const [current, setCurrent] = useState(value);
  useEffect(() => {
    setCurrent(value);
  }, [value]);
  return (
    <ColorSpectrum
      {...props}
      value={current}
      onChange={(next) => {
        setCurrent(next);
        onChange(next);
      }}
    />
  );
};

const meta = {
  title: "UI/Forms/ColorSpectrum",
  component: ColorSpectrum,
  render: (args) => <StatefulColorSpectrum {...args} />,
  args: { value: "#1E5C7E", ariaLabel: "Color", onChange: fn() },
  parameters: { layout: "centered" },
} satisfies Meta<typeof ColorSpectrum>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LightColor: Story = {
  args: { value: "#F4F3EF" },
};

export const HexEntry: Story = {
  play: async ({ canvas, args }) => {
    const hex = canvas.getByLabelText("Color hex value");
    await userEvent.clear(hex);
    await userEvent.type(hex, "#22C55E{Enter}");
    await expect(args.onChange).toHaveBeenCalledWith("#22C55E");
  },
};
