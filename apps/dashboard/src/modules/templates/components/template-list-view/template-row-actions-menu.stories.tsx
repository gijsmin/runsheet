import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { TEMPLATE_CONNECTED_FIXTURE_ROW } from "./__fixtures__/template-list-fixtures";
import { TemplateRowActionsMenu } from "./template-row-actions-menu";

const activeRow = TEMPLATE_CONNECTED_FIXTURE_ROW;

const meta = {
  title: "Dashboard/Templates/List/TemplateRowActionsMenu",
  component: TemplateRowActionsMenu,
  parameters: { layout: "centered" },
  args: {
    row: activeRow,
    onEdit: fn(),
    onDuplicate: fn(),
    onArchive: fn(),
    onRestore: fn(),
  },
} satisfies Meta<typeof TemplateRowActionsMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Active row: Edit · Duplicate · Archive, then a disabled destructive Delete. */
export const Active: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Template actions" }),
    );
    await expect(
      await screen.findByRole("menuitem", { name: "Edit" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "Archive" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("menuitem", { name: "Delete" }),
    ).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(screen.getByRole("menuitem", { name: "Duplicate" }));
    await expect(args.onDuplicate).toHaveBeenCalledWith("tpl-1");
  },
};

/** Archived row swaps Archive for Restore. */
export const Archived: Story = {
  args: { row: { ...activeRow, status: "ARCHIVED" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Template actions" }),
    );
    await expect(
      await screen.findByRole("menuitem", { name: "Restore" }),
    ).toBeInTheDocument();
  },
};
