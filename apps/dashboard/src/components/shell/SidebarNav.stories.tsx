import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { WorkspaceSection } from "@/components/shell/route-shell/types";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const fullWorkspace = createMockWorkspace({
  slug: "demo",
  permissions: [
    "workspace.view",
    "workspace.update",
    "workspace.members.view",
    "workspace.billing.view",
    "workspace.billing.manage",
    "workspace.roles.view",
    "activity.view",
  ],
});

const limitedWorkspace = createMockWorkspace({
  id: "ws_limited",
  name: "Door Team",
  slug: "door-team",
  permissions: ["workspace.view"],
});

const meta = {
  title: "Dashboard/Shell/SidebarNav",
  component: SidebarNav,
  args: {
    activeSection: "events" satisfies WorkspaceSection,
    workspace: fullWorkspace,
  },
  decorators: [
    (Story) => (
      <aside className="w-64 rounded-lg border border-sidebar-border bg-sidebar p-2 text-sidebar-foreground">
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
} satisfies Meta<typeof SidebarNav>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EventsActive: Story = {
  // Guards the `activity.view` permission key: the Activity nav item only
  // renders when the workspace grants it.
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: /Activity/i }),
    ).toBeInTheDocument();
  },
};

export const MembersActive: Story = {
  args: {
    activeSection: "members",
  },
};

export const SettingsExpanded: Story = {
  args: {
    activeSection: "billing",
  },
};

export const LimitedPermissions: Story = {
  args: {
    activeSection: "events",
    workspace: limitedWorkspace,
  },
};
