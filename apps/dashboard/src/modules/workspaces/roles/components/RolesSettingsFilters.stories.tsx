import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  RolesFilterBar,
  RolesScopeTabs,
} from "@/modules/workspaces/roles/components/roles-settings-filters";

const meta = {
  title: "Dashboard/Roles/RolesSettingsFilters",
  component: RolesFilterBar,
  args: {
    search: "",
    typeFilter: "all",
    sort: "name",
    typeCounts: { all: 8, system: 5, custom: 3 },
    onSearchChange: fn(),
    onTypeFilterChange: fn(),
    onSortChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(64rem,calc(100vw-2rem))] px-5">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof RolesFilterBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FilterBarDefault: Story = {};

export const FilterBarSystemFilter: Story = {
  args: {
    typeFilter: "system",
  },
};

export const FilterBarSortByAssigned: Story = {
  args: {
    sort: "assigned",
  },
};

export const FilterBarWithSearch: Story = {
  args: {
    search: "admin",
  },
};

export const ScopeTabsWorkspace: Story = {
  render: () => (
    <RolesScopeTabs
      scope="WORKSPACE"
      scopeCounts={{ WORKSPACE: 5, EVENT: 3 }}
      onScopeChange={fn()}
    />
  ),
};

export const ScopeTabsEvent: Story = {
  render: () => (
    <RolesScopeTabs
      scope="EVENT"
      scopeCounts={{ WORKSPACE: 5, EVENT: 3 }}
      onScopeChange={fn()}
    />
  ),
};
