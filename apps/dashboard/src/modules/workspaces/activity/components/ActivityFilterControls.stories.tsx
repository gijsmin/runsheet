import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  ActiveFilterChips,
  ActivityFilterControls,
} from "@/modules/workspaces/activity/components/activity-filter-bar";
import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import {
  EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  getWorkspaceActivityActiveFilterChips,
  type WorkspaceActivityFilters,
} from "@/modules/workspaces/activity/lib/activity-feed";

const actorOptions = [
  {
    id: "usr_morgan",
    label: "Morgan Admin",
    membershipId: "mbr_morgan",
  },
  {
    id: "usr_avery",
    label: "Avery Operations",
    membershipId: "mbr_avery",
  },
  {
    id: "usr_system",
    label: "System automation",
    membershipId: null,
  },
] satisfies ActorOption[];

const activeFilters = {
  actorUserIds: ["usr_morgan"],
  types: ["member_changes", "role_changes"],
  sinceDate: "2026-05-01",
  untilDate: "2026-05-25",
  includeEventScoped: true,
} satisfies WorkspaceActivityFilters;

const longLabelFilters = {
  actorUserIds: ["usr_morgan", "usr_avery"],
  types: ["member_changes", "role_changes", "workspace"],
  sinceDate: "2026-02-01",
  untilDate: "2026-05-25",
  includeEventScoped: true,
} satisfies WorkspaceActivityFilters;

const removeFilter = fn();
const clearFilters = fn();

const meta = {
  title: "Dashboard/Workspace Activity/ActivityFilterControls",
  component: ActivityFilterControls,
  args: {
    actorOptions,
    filters: EMPTY_WORKSPACE_ACTIVITY_FILTERS,
    onFiltersChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Story />
        </div>
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ActivityFilterControls>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithActiveFilters: Story = {
  args: {
    filters: activeFilters,
  },
};

export const NoActors: Story = {
  args: {
    actorOptions: [],
  },
};

export const FullWidth: Story = {
  args: {
    fullWidth: true,
    filters: activeFilters,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-4">
        <div className="grid gap-2">
          <Story />
        </div>
      </div>
    ),
  ],
};

export const ActiveFilterChipsWithLongLabels: Story = {
  render: () => (
    <ActiveFilterChips
      chips={getWorkspaceActivityActiveFilterChips(longLabelFilters, {
        actors: [
          ...actorOptions,
          {
            id: "usr_avery",
            label:
              "Avery Operations Coordinator With An Exceptionally Long Display Name",
          },
        ],
      })}
      onRemove={removeFilter}
      onClear={clearFilters}
    />
  ),
};
