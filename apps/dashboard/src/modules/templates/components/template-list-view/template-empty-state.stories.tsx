import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { TemplateEmptyState } from "./template-empty-state";

const meta = {
  title: "Dashboard/Templates/List/TemplateEmptyState",
  component: TemplateEmptyState,
  parameters: { layout: "fullscreen" },
  args: { canCreate: true, onCreate: fn() },
  decorators: [
    (Story) => (
      <div className="flex min-h-[640px] bg-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Viewers without create permission see the copy but no cards. */
export const ReadOnly: Story = { args: { canCreate: false } };

export const CreatesFromCard: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Briefing page/ }),
    );
    await expect(args.onCreate).toHaveBeenCalledWith("BRIEFING_PAGE");
  },
};
