import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  RoleScopeBadge,
  RoleTypeBadge,
} from "@/modules/workspaces/roles/components/role-badges";

const meta = {
  title: "Dashboard/Roles/RoleBadges",
  component: RoleTypeBadge,
  args: {
    isSystem: true,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof RoleTypeBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TypeBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <RoleTypeBadge isSystem />
      <RoleTypeBadge isSystem={false} />
    </div>
  ),
};

export const ScopeBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      <RoleScopeBadge scope="WORKSPACE" />
      <RoleScopeBadge scope="EVENT" />
    </div>
  ),
};
