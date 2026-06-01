import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CreateEventFooter } from "@/modules/events/create-event/components/create-event-footer";

const meta = {
  title: "Dashboard/Events/CreateEvent/CreateEventFooter",
  component: CreateEventFooter,
  args: {
    readiness: "empty",
    canSubmit: false,
    fetching: false,
    submitError: null,
    onSubmit: fn(),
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
} satisfies Meta<typeof CreateEventFooter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const NeedsBasics: Story = {
  args: {
    readiness: "basics",
  },
};

export const Validation: Story = {
  args: {
    readiness: "validation",
  },
};

export const Ready: Story = {
  args: {
    readiness: "ready",
    canSubmit: true,
  },
};

export const Items: Story = {
  args: {
    readiness: "items",
    canSubmit: true,
  },
};

export const Fetching: Story = {
  args: {
    readiness: "ready",
    canSubmit: true,
    fetching: true,
  },
};

export const WithSubmitError: Story = {
  args: {
    readiness: "ready",
    canSubmit: true,
    submitError:
      "We couldn't create the event. Check the dates section and try again.",
  },
};
