import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventsMobileRow } from "@/modules/events/components/events-mobile-row";
import { createMockEventsIndexEvent } from "@/storybook/mocks/factories";

const meta = {
  title: "Dashboard/Events/EventsMobileRow",
  component: EventsMobileRow,
  args: {
    event: createMockEventsIndexEvent(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventsMobileRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Upcoming: Story = {};

export const Current: Story = {
  args: {
    event: createMockEventsIndexEvent({
      name: "Main Stage Live Operations",
      scheduleState: "CURRENT",
    }),
  },
};

export const Archived: Story = {
  args: {
    event: createMockEventsIndexEvent({
      name: "Winter Showcase Archive",
      status: "ARCHIVED",
      scheduleState: "PAST",
    }),
  },
};

export const EmptySchedule: Story = {
  args: {
    event: createMockEventsIndexEvent({
      dates: [],
      location: null,
    }),
  },
};

export const LongContent: Story = {
  args: {
    event: createMockEventsIndexEvent({
      name: "International Partner And Sponsor Reception With Extended Accreditation",
      location:
        "Convention Center Hall 4, West Entrance, Amsterdam, Netherlands",
    }),
  },
};
