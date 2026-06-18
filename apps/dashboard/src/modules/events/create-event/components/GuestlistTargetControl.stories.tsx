import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { GuestlistTargetControl } from "@/modules/events/create-event/components/guestlist-target-control";
import { buildGuestlistRow } from "@/modules/events/create-event/test-builders";

const guestlists = [
  buildGuestlistRow({ id: "guestlist-guests", name: "Guests" }),
  buildGuestlistRow({ id: "guestlist-crew", name: "Crew" }),
  buildGuestlistRow({ id: "guestlist-vip", name: "VIP" }),
];

const meta = {
  title: "Dashboard/Events/CreateEvent/GuestlistTargetControl",
  component: GuestlistTargetControl,
  args: {
    guestlistRowIds: [],
    guestlists,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(20rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof GuestlistTargetControl>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllGuestlists: Story = {};

export const SingleGuestlistSelected: Story = {
  args: {
    guestlistRowIds: ["guestlist-crew"],
  },
};

export const MultipleGuestlistsSelected: Story = {
  args: {
    guestlistRowIds: ["guestlist-guests", "guestlist-vip"],
  },
};

export const NoGuestlistsAvailable: Story = {
  args: {
    guestlists: [],
  },
};
