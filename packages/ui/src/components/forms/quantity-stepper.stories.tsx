import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { QuantityStepper } from "./quantity-stepper";

const meta = {
  title: "UI/Forms/QuantityStepper",
  component: QuantityStepper,
  parameters: {
    layout: "centered",
  },
  args: {
    value: 2,
    onValueChange: () => {},
  },
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <QuantityStepper
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          args.onValueChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof QuantityStepper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Increase" }));
    await expect(canvas.getByText("3")).toBeInTheDocument();
  },
};

export const Bounded: Story = {
  args: { value: 0, min: 0, max: 3 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Decrease" }),
    ).toBeDisabled();
  },
};

export const Disabled: Story = {
  args: { value: 5, disabled: true },
};

export const Medium: Story = {
  args: { value: 8, size: "md" },
};
