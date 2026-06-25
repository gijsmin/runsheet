import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { TEMPLATE_STATUS_COUNTS } from "./__fixtures__/template-list-fixtures";
import { TemplateStatusTabs } from "./template-status-tabs";

const meta = {
  title: "Dashboard/Templates/List/TemplateStatusTabs",
  component: TemplateStatusTabs,
  parameters: { layout: "centered" },
  args: { value: "active", counts: TEMPLATE_STATUS_COUNTS, onChange: fn() },
} satisfies Meta<typeof TemplateStatusTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SelectsArchived: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Archived/ }));
    await expect(args.onChange).toHaveBeenCalledWith("archived");
  },
};
