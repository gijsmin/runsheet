import type { Meta, StoryObj } from "@storybook/react-vite";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { SegmentedControl } from "./segmented-control";

const meta = {
  title: "UI/Forms/SegmentedControl",
  component: SegmentedControl,
  parameters: { layout: "centered" },
  args: {
    value: "all",
    onValueChange: () => {},
    ariaLabel: "Status filter",
    options: [
      { value: "all", label: "All" },
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
    ],
  },
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <SegmentedControl
        {...args}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          args.onValueChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pending" }));
    await expect(
      canvas.getByRole("button", { name: "Pending" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

export const WithIcons: Story = {
  args: {
    value: "list",
    ariaLabel: "View mode",
    options: [
      {
        value: "list",
        label: "List",
        icon: <ListIcon className="size-3.5" />,
      },
      {
        value: "grid",
        label: "Grid",
        icon: <LayoutGridIcon className="size-3.5" />,
      },
    ],
  },
};

export const Medium: Story = {
  args: { size: "md" },
};
