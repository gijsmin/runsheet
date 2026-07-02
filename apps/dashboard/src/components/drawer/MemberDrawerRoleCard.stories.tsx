import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  DrawerRoleCard,
  type DrawerRoleOption,
  EventAccessAllEventsBox,
} from "@/components/drawer/member-drawer-role-card";

const adminRole: DrawerRoleOption = {
  id: "admin",
  name: "Admin",
  description: "Manage members and events.",
};

const roles: DrawerRoleOption[] = [
  {
    id: "owner",
    name: "Owner",
    description: "Full control of this workspace.",
  },
  adminRole,
  {
    id: "event_creator",
    name: "Event creator",
    description: "Create events and guestlists.",
  },
  { id: "viewer", name: "Viewer", description: "Read-only access." },
];

const meta = {
  title: "Dashboard/Drawer/MemberDrawerRoleCard",
  component: DrawerRoleCard,
  args: {
    role: adminRole,
    roles,
    disabled: false,
    description: "Manage members and events.",
    onRoleChange: fn(),
  },
  parameters: {
    layout: "padded",
    app: {},
  },
} satisfies Meta<typeof DrawerRoleCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const Busy: Story = {
  args: {
    busy: true,
  },
};

const eventAccessAllEventsStory: StoryObj<typeof EventAccessAllEventsBox> = {
  render: () => <EventAccessAllEventsBox />,
};

export const EventAccessAllEvents = eventAccessAllEventsStory;
