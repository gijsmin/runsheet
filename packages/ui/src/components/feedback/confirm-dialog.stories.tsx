import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ConfirmDialog } from "./confirm-dialog";

const meta = {
  title: "UI/Feedback/ConfirmDialog",
  component: ConfirmDialog,
  args: {
    open: true,
    title: "Confirm action",
    description: "Are you sure you want to proceed?",
    confirmLabel: "Confirm",
    cancelLabel: "Cancel",
    tone: "default",
    onOpenChange: fn(),
    onConfirm: fn(),
  },
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof ConfirmDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Destructive: Story = {
  args: {
    tone: "destructive",
    title: "Delete workspace",
    description:
      "This action cannot be undone. All data in this workspace will be permanently removed.",
    confirmLabel: "Delete",
  },
};

export const Disabled: Story = {
  args: {
    confirmDisabled: true,
    description:
      "The confirm button is disabled until the form is valid (e.g. typed-name confirmation).",
  },
};

export const Confirming: Story = {
  args: {
    confirming: true,
    confirmingLabel: "Saving…",
    description:
      "The confirm button shows a spinner and an alternative label while the action is in flight.",
  },
};

export const DestructiveConfirming: Story = {
  args: {
    tone: "destructive",
    title: "Deactivating workspace",
    description:
      "Combines destructive tone with the in-flight label swap for slow mutations.",
    confirmLabel: "Deactivate",
    confirmingLabel: "Deactivating…",
    confirming: true,
  },
};

export const WithCustomContent: Story = {
  args: {
    title: "Confirm URL change",
    description: "Old URLs will not redirect to the new slug.",
    children: (
      <div className="rounded-lg border border-border-1 bg-surface-2 p-3 text-xs">
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3">
          <span className="pt-0.5 font-medium text-text-3">Current</span>
          <span className="min-w-0 break-all font-mono leading-5 text-text-3">
            /events/old-slug
          </span>
        </div>
        <div className="my-2 border-border-1 border-t" />
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3">
          <span className="pt-0.5 font-medium text-text-3">New</span>
          <span className="min-w-0 break-all font-mono leading-5 text-foreground">
            /events/new-slug
          </span>
        </div>
      </div>
    ),
    confirmLabel: "Change URL",
  },
};

export const NoCancelButton: Story = {
  args: {
    cancelLabel: undefined,
    description:
      "Cancel button is omitted entirely when `cancelLabel` is not provided.",
  },
};
