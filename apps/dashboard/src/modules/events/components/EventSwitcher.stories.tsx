import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventSwitcher } from "@/modules/events/components/event-switcher";
import { createMockEvent } from "@/storybook/mocks/factories";

const activeEvent = createMockEvent();
const activeEventImage = activeEvent.image?.url
  ? { url: activeEvent.image.url }
  : null;

const meta = {
  title: "Dashboard/Events/EventSwitcher",
  component: EventSwitcher,
  args: {
    event: {
      id: activeEvent.id,
      slug: activeEvent.slug,
      name: activeEvent.name,
      status: activeEvent.status,
      permissions: activeEvent.permissions,
      image: activeEventImage,
    },
    workspaceSlug: "demo",
  },
  decorators: [
    (Story) => (
      <div className="w-64 rounded-lg border border-sidebar-border bg-sidebar p-2">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/events/spring-gala",
    },
    layout: "centered",
  },
} satisfies Meta<typeof EventSwitcher>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongEventName: Story = {
  args: {
    event: {
      id: "evt_long",
      slug: "international-partner-reception",
      name: "International Partner And Sponsor Reception",
      status: "ACTIVE",
      permissions: activeEvent.permissions,
      image: null,
    },
  },
};
