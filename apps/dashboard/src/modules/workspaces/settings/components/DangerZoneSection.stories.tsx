import type { Meta, StoryObj } from "@storybook/react-vite";
import { DangerZoneSection } from "@/modules/workspaces/settings/components/danger-zone-section";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import {
  createMockWorkspace,
  createMockWorkspaceRole,
} from "@/storybook/mocks/factories";

const ownerWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
  role: createMockWorkspaceRole({
    id: "role_owner",
    name: "Owner",
    key: "owner",
  }),
});

const adminWorkspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
  role: createMockWorkspaceRole({
    id: "role_admin",
    name: "Admin",
    key: "admin",
  }),
});

const meta = {
  title: "Dashboard/WorkspaceSettings/DangerZoneSection",
  component: DangerZoneSection,
  args: {
    workspace: ownerWorkspace,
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
      route: STORYBOOK_ROUTE,
      workspace: ownerWorkspace,
    },
  },
} satisfies Meta<typeof DangerZoneSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AsOwner: Story = {};

export const AsAdmin: Story = {
  args: {
    workspace: adminWorkspace,
  },
  parameters: {
    app: {
      route: STORYBOOK_ROUTE,
      workspace: adminWorkspace,
    },
  },
};
