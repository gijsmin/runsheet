import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateGuestlistsSection } from "@/modules/events/create-event/components/event-create-guestlists-section";
import { buildGuestlistRow } from "@/modules/events/create-event/test-builders";

const meta = {
  title: "Dashboard/Events/CreateEvent/EventCreateGuestlistsSection",
  component: EventCreateGuestlistsSection,
  args: {
    rows: [],
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] px-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof EventCreateGuestlistsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const SingleGuestlist: Story = {
  args: {
    rows: [buildGuestlistRow()],
  },
};

export const MultipleGuestlists: Story = {
  args: {
    rows: [
      buildGuestlistRow({
        id: "guestlist-guests",
        name: "Guests",
        description: "Standard invitees with plus-ones.",
        color: "#7C5CE0",
      }),
      buildGuestlistRow({
        id: "guestlist-press",
        name: "Press",
        description: "Journalists and photographers.",
        color: "#EF4444",
      }),
      buildGuestlistRow({
        id: "guestlist-crew",
        name: "Crew",
        description: "Production and AV team.",
        color: "#22C55E",
      }),
    ],
  },
};
