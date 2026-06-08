import type { Meta, StoryObj } from "@storybook/react-vite";
import { SettingsAutosaveStatus } from "./autosave-status";

const meta = {
  title: "Dashboard/Settings/AutosaveStatus",
  component: SettingsAutosaveStatus,
  args: {
    savedLabel: "Saved",
    status: "saved",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof SettingsAutosaveStatus>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saved: Story = {};

export const Saving: Story = {
  args: {
    status: "saving",
  },
};

export const Idle: Story = {
  args: {
    status: null,
  },
};
