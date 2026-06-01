import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ActiveStatusBadge,
  PendingInviteStatusBadge,
} from "@/components/drawer/member-drawer-status";

const meta = {
  title: "Dashboard/Drawer/MemberDrawerStatus",
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof ActiveStatusBadge>;

export default meta;

type ActiveStory = StoryObj<typeof ActiveStatusBadge>;
type PendingStory = StoryObj<typeof PendingInviteStatusBadge>;

export const Active: ActiveStory = {
  render: () => <ActiveStatusBadge />,
};

export const PendingInvite: PendingStory = {
  render: () => <PendingInviteStatusBadge />,
};
