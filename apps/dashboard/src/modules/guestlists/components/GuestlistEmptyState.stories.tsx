import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { GuestlistEmptyState } from "@/modules/guestlists/components/guestlist-empty-state";

const meta = {
  title: "Dashboard/Guestlists/GuestlistEmptyState",
  component: GuestlistEmptyState,
  args: {
    hasGuestlists: false,
    filter: "active",
    search: "",
    canCreate: true,
    limitReached: false,
    onCreate: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(42rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof GuestlistEmptyState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const EmptyLimitReached: Story = {
  args: {
    limitReached: true,
  },
};

export const NoSearchResults: Story = {
  args: {
    hasGuestlists: true,
    filter: "all",
    search: "sponsors",
  },
};

export const NoArchivedGuestlists: Story = {
  args: {
    hasGuestlists: true,
    filter: "archived",
  },
};

export const ReadOnly: Story = {
  args: {
    canCreate: false,
  },
};
