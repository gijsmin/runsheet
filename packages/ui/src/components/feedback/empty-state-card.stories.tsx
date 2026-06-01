import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArchiveIcon, InboxIcon, SearchXIcon } from "lucide-react";
import { Button } from "../ui/button";
import { EmptyStateCard } from "./empty-state-card";

const meta = {
  title: "UI/Feedback/EmptyStateCard",
  component: EmptyStateCard,
  args: {
    icon: InboxIcon,
    title: "No records yet",
    description: "Create the first record to start building this workspace.",
  },
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(36rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  tags: ["autodocs"],
} satisfies Meta<typeof EmptyStateCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithAction: Story = {
  args: {
    actions: <Button type="button">Create record</Button>,
  },
};

export const Filtered: Story = {
  args: {
    icon: SearchXIcon,
    title: "No matching results",
    description:
      "Adjust the current filters or clear them to show all records.",
    actions: (
      <Button type="button" variant="outline">
        Clear filters
      </Button>
    ),
  },
};

export const NoIcon: Story = {
  render: ({ icon: _icon, ...args }) => (
    <EmptyStateCard
      {...args}
      title="Nothing to show"
      description="This panel has no content for the selected state."
    />
  ),
};

export const LongContent: Story = {
  args: {
    icon: ArchiveIcon,
    title: "Archived records are hidden from this view",
    description:
      "Longer empty-state copy should wrap cleanly inside constrained panels without pushing the action out of view or creating awkward line lengths.",
    actions: (
      <Button type="button" variant="outline">
        Review archive
      </Button>
    ),
  },
};
