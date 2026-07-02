import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ImageToolbar, type ImageToolbarLabels } from "./image-toolbar";

const labels: ImageToolbarLabels = {
  menu: "Image options",
  replace: "Replace",
  remove: "Remove image",
  alignLeft: "Align left",
  alignCenter: "Align center",
  alignRight: "Align right",
  sizeNormal: "Normal width",
  sizeFull: "Full width",
  sizeBleed: "Edge to edge",
};

const meta = {
  title: "Templates/Editor/ImageToolbar",
  component: ImageToolbar,
  args: {
    labels,
    onWidthMode: fn(),
    onAlignment: fn(),
    onReplace: fn(),
    onRemove: fn(),
  },
  decorators: [
    (Story) => (
      <div className="dark flex min-h-32 items-center bg-background p-8">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ImageToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

const orderedButtonNames = [
  "Align left",
  "Align center",
  "Align right",
  "Normal width",
  "Full width",
  "Edge to edge",
  "Replace",
  "Remove image",
];

export const NormalWidth: Story = {
  args: {
    widthMode: "normal",
    alignment: "center",
  },
  play: async ({ canvas, args }) => {
    const toolbar = canvas.getByRole("toolbar", { name: "Image options" });
    const buttons = within(toolbar).getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(
      orderedButtonNames,
    );
    await expect(
      canvas.getByRole("button", { name: "Align center" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", { name: "Normal width" }),
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(canvas.getByRole("button", { name: "Align left" }));
    await expect(args.onAlignment).toHaveBeenCalledWith("left");
    await userEvent.click(canvas.getByRole("button", { name: "Full width" }));
    await expect(args.onWidthMode).toHaveBeenCalledWith("full");
    await userEvent.click(canvas.getByRole("button", { name: "Replace" }));
    await expect(args.onReplace).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Remove image" }));
    await expect(args.onRemove).toHaveBeenCalled();
  },
};

export const FullWidth: Story = {
  args: {
    widthMode: "full",
    alignment: "left",
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Align left" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Align center" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Align right" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Full width" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};
