import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EventCreateBasicsSection } from "@/modules/events/create-event/components/event-create-basics-section";
import { buildCreateEventFormState } from "@/modules/events/create-event/test-builders";

const meta = {
  title: "Dashboard/Events/CreateEvent/EventCreateBasicsSection",
  component: EventCreateBasicsSection,
  args: {
    form: buildCreateEventFormState(),
    patch: fn(),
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
} satisfies Meta<typeof EventCreateBasicsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const PartiallyFilled: Story = {
  args: {
    form: buildCreateEventFormState({
      name: "Spring Gala 2026",
    }),
  },
};

export const Filled: Story = {
  args: {
    form: buildCreateEventFormState({
      name: "Spring Gala 2026",
      description: "Annual fundraiser hosted by the foundation.",
      location: "The Conservatory, Amsterdam",
      timezone: "Europe/Amsterdam",
    }),
  },
};
