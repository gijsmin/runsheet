import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useEffect, useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { ColorPicker, DEFAULT_COLOR_PICKER_PALETTE } from "./colorpicker";

type ColorPickerStoryProps = ComponentProps<typeof ColorPicker>;

const StatefulColorPicker = ({
  onValueChange,
  value,
  ...props
}: ColorPickerStoryProps) => {
  const [currentValue, setCurrentValue] = useState(value);

  useEffect(() => {
    setCurrentValue(value);
  }, [value]);

  return (
    <ColorPicker
      {...props}
      value={currentValue}
      onValueChange={(nextValue) => {
        setCurrentValue(nextValue);
        onValueChange(nextValue);
      }}
    />
  );
};

const meta = {
  title: "UI/Forms/ColorPicker",
  component: ColorPicker,
  render: (args) => <StatefulColorPicker {...args} />,
  args: {
    value: DEFAULT_COLOR_PICKER_PALETTE[0],
    ariaLabel: "Accent color",
    onValueChange: fn(),
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ColorPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: {
    triggerSize: "sm",
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const CustomPalette: Story = {
  args: {
    value: "#0F766E",
    colors: ["#0F766E", "#2563EB", "#9333EA", "#BE123C"],
  },
};

export const Interactive: Story = {
  args: {
    value: "#0F766E",
    colors: ["#0F766E", "#2563EB", "#9333EA", "#BE123C"],
    onValueChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Accent color" }));

    const page = within(document.body);
    await userEvent.click(await page.findByRole("option", { name: "#2563EB" }));

    await expect(args.onValueChange).toHaveBeenCalledWith("#2563EB");
  },
};
