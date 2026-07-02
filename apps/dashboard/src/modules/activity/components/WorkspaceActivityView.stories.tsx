import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { WorkspaceActivityView } from "@/modules/activity/components/workspace-activity-view";
import {
  type ActivityFormatContext,
  EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  type WorkspaceActivityFilters,
} from "@/modules/activity/lib/activity-feed";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const emptyFormatContext: ActivityFormatContext = {
  invitations: [],
  members: [],
  roles: [],
};

const filteredFilters: WorkspaceActivityFilters = {
  ...EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  types: ["member_changes"],
};

const invalidDateFilters: WorkspaceActivityFilters = {
  ...EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  sinceDate: "2026-05-26",
  untilDate: "2026-05-01",
};

const baseArgs = {
  workspaceSlug: workspace.slug,
  filters: EMPTY_WORKSPACE_ACTIVITY_FILTERS,
  onFiltersChange: fn(),
  actorOptions: [],
  actorOptionsById: new Map(),
  activeChips: [],
  isFiltered: false,
  groups: [],
  formatContext: emptyFormatContext,
  mobileFiltersOpen: false,
  onMobileFiltersOpenChange: fn(),
  fetching: false,
  hasRows: false,
  invalidDateRange: false,
  errorMessage: null,
  hasNextPage: false,
  loadingMore: false,
  onRefresh: fn(),
  onLoadMore: fn(),
};

const meta = {
  title: "Dashboard/Activity/WorkspaceActivityView",
  component: WorkspaceActivityView,
  args: baseArgs,
  parameters: {
    layout: "padded",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof WorkspaceActivityView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Loading: Story = {
  args: {
    fetching: true,
  },
};

export const FilteredEmpty: Story = {
  args: {
    filters: filteredFilters,
    isFiltered: true,
    activeChips: [
      {
        id: "type:member_changes",
        kind: "type",
        label: "Type: Member changes",
        prefix: "Type",
        valueLabel: "Member changes",
        value: "member_changes",
      },
    ],
  },
};

export const WithError: Story = {
  args: {
    errorMessage: "Activity could not be loaded.",
  },
};

export const InvalidDateRange: Story = {
  args: {
    filters: invalidDateFilters,
    invalidDateRange: true,
  },
};
