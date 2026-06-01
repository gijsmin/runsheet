import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateGuestlistRow } from "@/modules/events/create-event/components/event-create-guestlist-row";
import { buildGuestlistRow } from "@/modules/events/create-event/test-builders";

const meta = {
  title: "Dashboard/Events/CreateEvent/EventCreateGuestlistRow",
  component: EventCreateGuestlistRow,
  args: {
    row: buildGuestlistRow(),
    onChange: fn(),
    onDuplicate: fn(),
    onRemove: fn(),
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
    app: {},
  },
} satisfies Meta<typeof EventCreateGuestlistRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithDescription: Story = {
  args: {
    row: buildGuestlistRow({
      name: "Press",
      description: "Journalists, photographers, and creators.",
      color: "#EF4444",
    }),
  },
};

export const LongName: Story = {
  args: {
    row: buildGuestlistRow({
      name: "Production crew, AV team, and on-site stage hands",
      description: "Includes load-in and load-out shifts.",
      color: "#22C55E",
    }),
  },
};
