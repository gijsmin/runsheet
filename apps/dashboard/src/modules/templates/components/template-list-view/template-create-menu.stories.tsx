import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { TemplateCreateMenu } from "./template-create-menu";

const meta = {
  title: "Dashboard/Templates/List/TemplateCreateMenu",
  component: TemplateCreateMenu,
  parameters: { layout: "centered" },
  args: { onCreate: fn() },
} satisfies Meta<typeof TemplateCreateMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Opening the menu and choosing a type starts creation with that type. */
export const CreatesType: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: /New template/ }));
    await userEvent.click(
      await screen.findByRole("menuitem", {
        name: /Partner worksheet(?! email)/,
      }),
    );
    await expect(args.onCreate).toHaveBeenCalledWith("ORDER_PAGE");
  },
};
