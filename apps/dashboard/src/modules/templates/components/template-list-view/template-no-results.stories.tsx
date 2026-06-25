import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { TemplateNoResults } from "./template-no-results";

const meta = {
  title: "Dashboard/Templates/List/TemplateNoResults",
  component: TemplateNoResults,
  parameters: { layout: "fullscreen" },
  args: { onClearFilters: fn() },
  decorators: [
    (Story) => (
      <div className="flex min-h-[480px] bg-surface">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateNoResults>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ClearsFilters: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear filters" }),
    );
    await expect(args.onClearFilters).toHaveBeenCalled();
  },
};
