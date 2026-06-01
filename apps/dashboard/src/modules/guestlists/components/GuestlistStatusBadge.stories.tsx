import type { Meta, StoryObj } from "@storybook/react-vite";
import { GuestlistStatusBadge } from "@/modules/guestlists/components/guestlist-status-badge";

const meta = {
  title: "Dashboard/Guestlists/GuestlistStatusBadge",
  component: GuestlistStatusBadge,
  args: {
    status: "ACTIVE",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof GuestlistStatusBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Archived: Story = {
  args: {
    status: "ARCHIVED",
  },
};
