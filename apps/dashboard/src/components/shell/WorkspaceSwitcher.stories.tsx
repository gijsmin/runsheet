import type { Meta, StoryObj } from "@storybook/react-vite";
import { WorkspaceSwitcher } from "@/components/shell/workspace-switcher";
import {
  createMockMembershipWorkspace,
  createMockWorkspace,
  createMockWorkspaceMembership,
} from "@/storybook/mocks/factories";

const activeWorkspace = createMockWorkspace({
  id: "ws_northstar",
  name: "Northstar Events",
  slug: "demo",
});

const productionWorkspace = createMockWorkspace({
  id: "ws_production",
  name: "Production Desk",
  slug: "production-desk",
});

const longWorkspace = createMockWorkspace({
  id: "ws_long",
  name: "International Hospitality Partner Access Workspace",
  slug: "international-hospitality-partners",
});

const closedWorkspace = createMockWorkspace({
  id: "ws_closed",
  name: "Winter Showcase Archive",
  slug: "winter-showcase",
  deactivatedAt: "2026-01-15T12:00:00.000Z",
});

const activeMembership = createMockWorkspaceMembership({
  id: "membership_northstar",
  workspace: createMockMembershipWorkspace(activeWorkspace),
});

const memberships = [
  activeMembership,
  createMockWorkspaceMembership({
    id: "membership_production",
    workspace: createMockMembershipWorkspace(productionWorkspace),
  }),
  createMockWorkspaceMembership({
    id: "membership_long",
    workspace: createMockMembershipWorkspace(longWorkspace),
  }),
];

const meta = {
  title: "Dashboard/Shell/WorkspaceSwitcher",
  component: WorkspaceSwitcher,
  args: {
    activeWorkspace,
    memberships,
  },
  decorators: [
    (Story) => (
      <aside className="w-72 rounded-lg border border-sidebar-border bg-sidebar p-2 text-sidebar-foreground">
        <Story />
      </aside>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/events",
    },
    layout: "centered",
  },
} satisfies Meta<typeof WorkspaceSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MultipleWorkspaces: Story = {};

export const SingleWorkspace: Story = {
  args: {
    memberships: [activeMembership],
  },
};

export const LongActiveWorkspace: Story = {
  args: {
    activeWorkspace: longWorkspace,
    memberships,
  },
};

export const WithClosedWorkspace: Story = {
  args: {
    memberships: [
      ...memberships,
      createMockWorkspaceMembership({
        id: "membership_closed",
        workspace: createMockMembershipWorkspace(closedWorkspace),
      }),
    ],
  },
};
