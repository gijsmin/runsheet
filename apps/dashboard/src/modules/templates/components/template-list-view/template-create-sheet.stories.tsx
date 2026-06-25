import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { TemplateCreateSheet } from "./template-create-sheet";

const meta = {
  title: "Dashboard/Templates/List/TemplateCreateSheet",
  component: TemplateCreateSheet,
  parameters: { layout: "fullscreen" },
  args: { open: true, onOpenChange: fn(), onCreate: fn() },
} satisfies Meta<typeof TemplateCreateSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {};

export const CreatesType: Story = {
  play: async ({ args }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: /Briefing page/ }),
    );
    await expect(args.onCreate).toHaveBeenCalledWith("BRIEFING_PAGE");
  },
};
