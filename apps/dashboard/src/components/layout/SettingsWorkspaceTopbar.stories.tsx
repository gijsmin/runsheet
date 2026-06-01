import { Button } from "@runsheet/ui/components/ui/button";
import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlusIcon } from "lucide-react";
import { expect, fn, userEvent } from "storybook/test";
import { SettingsWorkspaceTopbar } from "./settings-workspace-topbar";

const onAction = fn();

const meta = {
  title: "Dashboard/Layout/SettingsWorkspaceTopbar",
  component: SettingsWorkspaceTopbar,
  args: {
    title: "Items",
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SettingsWorkspaceTopbar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithAction: Story = {
  args: {
    action: (
      <Button type="button" size="sm" onClick={onAction}>
        <PlusIcon data-icon="inline-start" aria-hidden="true" />
        New item
      </Button>
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Settings")).toBeInTheDocument();
    await expect(canvas.getByText("Items")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: /new item/i }));
    await expect(onAction).toHaveBeenCalled();
  },
};

export const TitleOnly: Story = {
  args: {
    title: "Guestlists",
  },
};
