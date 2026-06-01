import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { GuestlistDetailHeader } from "@/modules/guestlists/components/guestlist-detail-header";
import { createMockGuestlist } from "@/storybook/mocks/factories";

const meta = {
  title: "Dashboard/Guestlists/GuestlistDetailHeader",
  component: GuestlistDetailHeader,
  args: {
    name: "VIP Guests",
    codePrefix: "VIP",
    guestlist: createMockGuestlist(),
    activeFieldCount: 3,
    canArchive: true,
    canRestore: true,
    onArchive: fn(),
    onRestore: fn(),
    onCloseEditor: fn(),
  },
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof GuestlistDetailHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Archived: Story = {
  args: {
    guestlist: createMockGuestlist({ status: "ARCHIVED" }),
  },
};

export const NewGuestlist: Story = {
  args: {
    name: "",
    codePrefix: "",
    guestlist: null,
    activeFieldCount: 0,
  },
};

export const ManyCustomFields: Story = {
  args: {
    activeFieldCount: 12,
  },
};
