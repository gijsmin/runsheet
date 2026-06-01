import type { Meta, StoryObj } from "@storybook/react-vite";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { WorkspaceLogoControl } from "@/modules/workspaces/settings/components/workspace-logo-control";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const baseWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const workspaceWithoutLogo = {
  ...baseWorkspace,
  logo: null,
} as unknown as WorkspaceSettingsRecord;

const workspaceWithLogo = {
  ...baseWorkspace,
  logo: {
    id: "file_logo",
    url: "https://placehold.co/200x200/5E6AD2/ffffff?text=NE",
  },
} as unknown as WorkspaceSettingsRecord;

const meta = {
  title: "Dashboard/WorkspaceSettings/WorkspaceLogoControl",
  component: WorkspaceLogoControl,
  args: {
    workspace: workspaceWithoutLogo,
  },
  decorators: [
    (Story) => (
      <div className="flex w-[min(20rem,calc(100vw-2rem))] justify-end">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {
      workspace: baseWorkspace,
    },
  },
} satisfies Meta<typeof WorkspaceLogoControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoLogo: Story = {};

export const WithLogo: Story = {
  args: {
    workspace: workspaceWithLogo,
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    workspace: workspaceWithLogo,
  },
};
