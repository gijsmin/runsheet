import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarIcon, TicketIcon, UsersIcon } from "lucide-react";
import { SectionPlaceholderRow } from "@/modules/events/create-event/components/section-placeholder-row";

const meta = {
  title: "Dashboard/Events/CreateEvent/SectionPlaceholderRow",
  component: SectionPlaceholderRow,
  args: {
    icon: CalendarIcon,
    title: "Add the event's dates",
    hint: "Pick a show day plus any load-in or load-out slots.",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof SectionPlaceholderRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DatesEmpty: Story = {};

export const GuestlistsEmpty: Story = {
  args: {
    icon: UsersIcon,
    title: "Add a guestlist",
    hint: "Group your attendees so you can scan their lifecycle later.",
  },
};

export const ItemsEmpty: Story = {
  args: {
    icon: TicketIcon,
    title: "Add an item (optional)",
    hint: "Things attendees get when they check in — tickets, vouchers, parking…",
  },
};
