import type { Meta, StoryObj } from "@storybook/react-vite";
import { ShellBreadcrumbs } from "@/components/shell/breadcrumbs";
import type { RouteShellCrumb } from "@/components/shell/route-shell/types";

const linkedBreadcrumbs = [
  {
    label: "Northstar Events",
    to: "/$workspaceSlug/events",
    params: { workspaceSlug: "demo" },
  },
  {
    label: "Spring Gala 2026",
    to: "/$workspaceSlug/events/$eventSlug",
    params: { workspaceSlug: "demo", eventSlug: "spring-gala" },
  },
  { label: "Guestlists" },
] satisfies RouteShellCrumb[];

const meta = {
  title: "Dashboard/Shell/ShellBreadcrumbs",
  component: ShellBreadcrumbs,
  args: {
    breadcrumbs: linkedBreadcrumbs,
  },
  decorators: [
    (Story) => (
      <div className="flex h-11 w-[min(42rem,calc(100vw-2rem))] items-center rounded-lg border border-border-1 bg-canvas px-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: {
      route: "/demo/events/spring-gala/settings/guestlists",
    },
    layout: "centered",
  },
} satisfies Meta<typeof ShellBreadcrumbs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LinkedTrail: Story = {};

export const FallbackTitle: Story = {
  args: {
    breadcrumbs: [],
  },
};

export const LongLabels: Story = {
  args: {
    breadcrumbs: [
      {
        label: "International Hospitality Partner Access Workspace",
        to: "/$workspaceSlug/events",
        params: { workspaceSlug: "demo" },
      },
      {
        label: "European Sponsor Reception And Accreditation Operations",
        to: "/$workspaceSlug/events/$eventSlug",
        params: { workspaceSlug: "demo", eventSlug: "spring-gala" },
      },
      { label: "Detailed onsite handoff notes" },
    ],
  },
};
