import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { SlugChangeConfirmDialog } from "@/modules/workspaces/settings/components/slug-change-confirm-dialog";

const meta = {
  title: "Dashboard/WorkspaceSettings/SlugChangeConfirmDialog",
  component: SlugChangeConfirmDialog,
  args: {
    open: true,
    oldSlug: "northstar-events",
    newSlug: "northstar-events-2026",
    onCancel: fn(),
    onConfirm: fn(),
  },
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof SlugChangeConfirmDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Submitting: Story = {
  args: {
    isSubmitting: true,
  },
};
