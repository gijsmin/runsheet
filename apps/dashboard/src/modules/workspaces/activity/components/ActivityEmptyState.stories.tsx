import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  ActivityEmptyState,
  ActivityTimelineSkeleton,
} from "@/modules/workspaces/activity/components/activity-empty-state";

const meta = {
  title: "Dashboard/Workspace Activity/ActivityEmptyState",
  component: ActivityEmptyState,
  args: {
    isFiltered: false,
    onClear: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(42rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ActivityEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unfiltered: Story = {};

export const FilteredWithClearAction: Story = {
  args: {
    isFiltered: true,
  },
};

export const Skeleton: Story = {
  render: () => <ActivityTimelineSkeleton />,
};
