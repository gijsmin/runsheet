import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MemberDrawerHeader } from "@/components/drawer/member-drawer-header";
import {
  ActiveStatusBadge,
  PendingInviteStatusBadge,
} from "@/components/drawer/member-drawer-status";

const meta = {
  title: "Dashboard/Drawer/MemberDrawerHeader",
  component: MemberDrawerHeader,
  args: {
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-full max-w-[36rem]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "padded",
    app: {},
  },
} satisfies Meta<typeof MemberDrawerHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {
  args: {
    title: "Ada Lovelace",
    email: "ada@example.com",
    avatarSeed: "ada@example.com",
    status: <ActiveStatusBadge />,
    meta: ["Joined Jan 12, 2026"],
  },
};

export const Self: Story = {
  args: {
    title: "Ada Lovelace",
    suffix: "(you)",
    email: "ada@example.com",
    avatarSeed: "ada@example.com",
    status: <ActiveStatusBadge />,
    meta: ["Joined Jan 12, 2026"],
  },
};

export const PendingInvite: Story = {
  args: {
    title: "alex@example.com",
    email: "alex@example.com",
    avatarSeed: "alex@example.com",
    status: <PendingInviteStatusBadge />,
    meta: ["Invited 3 days ago", "—"],
  },
};

export const LongName: Story = {
  args: {
    title:
      "A name that is so long it should truncate in the drawer header layout",
    email: "very.long.email@example.com",
    avatarSeed: "long",
    status: <ActiveStatusBadge />,
    meta: ["Joined Mar 1, 2025"],
  },
};
