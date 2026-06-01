import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DeactivateWorkspaceDialog } from "@/modules/workspaces/settings/components/deactivate-workspace-dialog";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const meta = {
  title: "Dashboard/WorkspaceSettings/DeactivateWorkspaceDialog",
  component: DeactivateWorkspaceDialog,
  args: {
    workspace,
    open: true,
    onOpenChange: fn(),
    onSuccess: fn(),
  },
  parameters: {
    layout: "centered",
    app: {
      workspace,
    },
  },
} satisfies Meta<typeof DeactivateWorkspaceDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongWorkspaceName: Story = {
  args: {
    workspace: createMockWorkspace({
      name: "Northstar International Events & Productions",
      slug: "northstar-intl-events-and-productions",
    }),
  },
};
