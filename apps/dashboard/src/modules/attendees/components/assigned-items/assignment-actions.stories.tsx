import type { Meta, StoryObj } from "@storybook/react-vite";
import { CheckIcon } from "lucide-react";
import { expect, fn, within } from "storybook/test";
import { AssignmentActions } from "@/modules/attendees/components/assigned-items/assignment-actions";

const meta = {
  title: "Dashboard/Attendees/AssignedItems/AssignmentActions",
  component: AssignmentActions,
  args: {
    busy: false,
    cancel: { label: "Cancel", onClick: fn() },
    primary: { label: "Assign items", onClick: fn(), disabled: true },
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof AssignmentActions>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Composer, nothing selected: plain labels, both assign actions disabled. */
export const ComposerEmpty: Story = {
  args: {
    className: "border-border-1 border-t p-3",
    secondary: { label: "Assign & approve", onClick: fn(), disabled: true },
    primary: { label: "Assign items", onClick: fn(), disabled: true },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Assign items" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "Assign & approve" }),
    ).toBeDisabled();
  },
};

/** Composer with a selection: count-form labels, actions enabled. */
export const ComposerWithCount: Story = {
  args: {
    className: "border-border-1 border-t p-3",
    secondary: { label: "Assign & approve 3", onClick: fn() },
    primary: { label: "Assign 3 items", onClick: fn() },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Assign 3 items" }),
    ).toBeEnabled();
  },
};

/** Inline editor: Remove on the left, Cancel · Save & approve · Save on the right. */
export const EditFooter: Story = {
  args: {
    className: "p-3",
    destructive: { label: "Remove assignment", onClick: fn() },
    secondary: { label: "Save & approve", onClick: fn() },
    secondaryIcon: <CheckIcon data-icon="inline-start" aria-hidden />,
    primary: { label: "Save", onClick: fn() },
    primaryIcon: <CheckIcon data-icon="inline-start" aria-hidden />,
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Remove assignment" }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeEnabled();
  },
};

/** Busy disables every action. */
export const Busy: Story = {
  args: {
    className: "border-border-1 border-t p-3",
    busy: true,
    secondary: { label: "Assign & approve 3", onClick: fn() },
    primary: { label: "Assign 3 items", onClick: fn() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const button of canvas.getAllByRole("button")) {
      await expect(button).toBeDisabled();
    }
  },
};
