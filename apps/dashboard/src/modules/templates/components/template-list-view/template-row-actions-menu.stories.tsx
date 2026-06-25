import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import type { TemplateListRow } from "../types";
import { TemplateRowActionsMenu } from "./template-row-actions-menu";

const activeRow: TemplateListRow = {
  id: "tpl-1",
  name: "Attendee confirmation email",
  description: "Sent when an attendee is approved.",
  type: "ATTENDEE_EMAIL",
  status: "ACTIVE",
  usedBy: { kind: "none" },
  updatedAt: new Date().toISOString(),
};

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
