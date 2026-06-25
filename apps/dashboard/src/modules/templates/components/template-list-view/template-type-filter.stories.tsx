import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { TEMPLATE_TYPE_COUNTS } from "./__fixtures__/template-list-fixtures";
import { TemplateTypeFilter } from "./template-type-filter";

const meta = {
  title: "Dashboard/Templates/List/TemplateTypeFilter",
  component: TemplateTypeFilter,
  parameters: { layout: "centered" },
  args: { value: "all", counts: TEMPLATE_TYPE_COUNTS, onChange: fn() },
} satisfies Meta<typeof TemplateTypeFilter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Opening the popover and choosing a type reports it and closes. */
export const SelectsType: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Filter by type" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: /Briefing page/ }),
    );
    await expect(args.onChange).toHaveBeenCalledWith("BRIEFING_PAGE");
  },
};
