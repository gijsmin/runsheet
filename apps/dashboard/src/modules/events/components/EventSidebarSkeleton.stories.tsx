import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventSidebarSkeleton } from "@/modules/events/components/event-sidebar-skeleton";

const meta = {
  title: "Dashboard/Events/EventSidebarSkeleton",
  component: EventSidebarSkeleton,
  decorators: [
    (Story) => (
      <SidebarProvider className="min-h-svh bg-background">
        <Story />
        <main className="min-h-svh flex-1 bg-background" />
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof EventSidebarSkeleton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {};
