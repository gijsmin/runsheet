import { WorkspaceMain } from "@runsheet/ui/components/layout/workspace";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ItemsListHeader } from "@/modules/items/components/items-list-header";

const meta = {
  title: "Dashboard/Items/ItemsListHeader",
  component: ItemsListHeader,
  args: {
    isArchivedEvent: false,
    viewOnly: false,
  },
  decorators: [
    (Story) => (
      <WorkspaceMain className="w-[min(48rem,calc(100vw-2rem))]">
        <Story />
      </WorkspaceMain>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof ItemsListHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ArchivedEvent: Story = {
  args: {
    isArchivedEvent: true,
  },
};

export const ViewOnly: Story = {
  args: {
    viewOnly: true,
  },
};
