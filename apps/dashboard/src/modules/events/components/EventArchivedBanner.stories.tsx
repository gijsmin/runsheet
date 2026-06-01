import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventArchivedBanner } from "@/modules/events/components/event-archived-banner";

const meta = {
  title: "Dashboard/Events/EventArchivedBanner",
  component: EventArchivedBanner,
  decorators: [
    (Story) => (
      <div className="w-[min(44rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventArchivedBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
