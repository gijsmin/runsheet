import type { Meta, StoryObj } from "@storybook/react-vite";
import { ClipboardListIcon, FileTextIcon, type LucideIcon } from "lucide-react";
import { UnfinishedRouteState } from "@/components/routing/unfinished-route-state";

const meta = {
  title: "Dashboard/Routing/UnfinishedRouteState",
  component: UnfinishedRouteState,
  args: {
    eyebrow: "Coming soon",
    title: "Briefings",
    description:
      "This event section is planned, but the workflow is not available yet.",
    icon: ClipboardListIcon,
    workspaceSlug: "demo",
    backLabel: "Back to events",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))] rounded-lg border border-border bg-background px-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/events/spring-gala/briefings",
    },
    layout: "centered",
  },
} satisfies Meta<typeof UnfinishedRouteState>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CustomSection: Story = {
  args: {
    eyebrow: "Planned route",
    title: "Reports and exports",
    description:
      "Reporting will collect attendance, item issuing, and list progress once the reporting slice ships.",
    icon: FileTextIcon as LucideIcon,
    backLabel: "Return to event list",
  },
};

export const LongContent: Story = {
  args: {
    title: "International partner operations dashboard",
    description:
      "This placeholder keeps the route stable while the detailed operator dashboard for partner coordination, accreditation exports, briefing completion, and onsite handoff notes is still being designed.",
  },
};
