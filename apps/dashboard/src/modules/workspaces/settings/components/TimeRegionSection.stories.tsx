import type { Meta, StoryObj } from "@storybook/react-vite";
import type { WorkspaceSettingsRecord } from "@/modules/workspaces/settings/api/use-workspace-settings";
import { TimeRegionSection } from "@/modules/workspaces/settings/components/time-region-section";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const baseWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const buildSettingsRecord = (
  overrides: Partial<{
    defaultTimezone: string | null;
    defaultLocale: string | null;
    startOfWeek: string | null;
  }> = {},
): WorkspaceSettingsRecord =>
  ({
    ...baseWorkspace,
    defaultTimezone: "Europe/Amsterdam",
    defaultLocale: null,
    startOfWeek: null,
    ...overrides,
  }) as unknown as WorkspaceSettingsRecord;

const meta = {
  title: "Dashboard/WorkspaceSettings/TimeRegionSection",
  component: TimeRegionSection,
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
} satisfies Meta<typeof TimeRegionSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FallbackDefaults: Story = {};

export const WithLocaleAndStartOfWeek: Story = {
  args: {
    workspace: buildSettingsRecord({
      defaultTimezone: "Europe/Amsterdam",
      defaultLocale: "EN_NL",
      startOfWeek: "MONDAY",
    }),
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
    workspace: buildSettingsRecord({
      defaultTimezone: "America/Los_Angeles",
      defaultLocale: "EN_US",
      startOfWeek: "SUNDAY",
    }),
  },
};
