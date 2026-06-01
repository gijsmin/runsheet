import type { Meta, StoryObj } from "@storybook/react-vite";
import { DrawerTabLink } from "@/components/drawer/drawer-tab-link";

const meta = {
  title: "Dashboard/Drawer/DrawerTabLink",
  component: DrawerTabLink,
  args: {
    active: false,
    children: "Details",
    to: "/$workspaceSlug/settings/billing",
    params: { workspaceSlug: "demo" },
  },
  parameters: {
    layout: "centered",
    app: {
      route: "/demo/settings/billing",
    },
  },
  render: (args) => (
    <div className="flex gap-5 border-border-1 border-b px-5">
      <DrawerTabLink {...args} />
    </div>
  ),
} satisfies Meta<typeof DrawerTabLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Active: Story = {
  args: {
    active: true,
  },
};

export const TabVariant: Story = {
  args: {
    variant: "tab",
  },
  render: (args) => (
    <div className="flex gap-5" role="tablist">
      <DrawerTabLink {...args} />
    </div>
  ),
};

export const TabVariantActive: Story = {
  args: {
    variant: "tab",
    active: true,
  },
  render: (args) => (
    <div className="flex gap-5" role="tablist">
      <DrawerTabLink {...args} />
    </div>
  ),
};
