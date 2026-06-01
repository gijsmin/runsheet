import type { Meta, StoryObj } from "@storybook/react-vite";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { WorkspaceSettingsForm } from "@/modules/workspaces/settings/components/workspace-settings-form";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const baseWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const buildSettingsRecord = (
  overrides: Partial<{
    name: string;
    slug: string;
    logo: { id: string; url: string } | null;
  }> = {},
): WorkspaceSettingsRecord =>
  ({
    ...baseWorkspace,
    defaultTimezone: "Europe/Amsterdam",
    defaultLocale: null,
    startOfWeek: null,
    logo: null,
    ...overrides,
  }) as unknown as WorkspaceSettingsRecord;

const meta = {
  title: "Dashboard/WorkspaceSettings/WorkspaceSettingsForm",
  component: WorkspaceSettingsForm,
  args: {
    workspace: buildSettingsRecord(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))]">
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
} satisfies Meta<typeof WorkspaceSettingsForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithLogo: Story = {
  args: {
    workspace: buildSettingsRecord({
      logo: {
        id: "file_logo",
        url: "https://placehold.co/200x200/5E6AD2/ffffff?text=NE",
      },
    }),
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    workspace: buildSettingsRecord({
      logo: {
        id: "file_logo",
        url: "https://placehold.co/200x200/5E6AD2/ffffff?text=NE",
      },
    }),
  },
};
