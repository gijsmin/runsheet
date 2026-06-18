import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  TicketIcon,
  UsersIcon,
} from "lucide-react";
import { Badge } from "../ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "../ui/sidebar";
import { AppShell } from "./app-shell";

const meta = {
  title: "UI/Layout/AppShell",
  component: AppShell,
  args: {
    sidebar: null,
    children: null,
  },
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof AppShell>;

export default meta;

type Story = StoryObj<typeof meta>;

const nav = [
  { label: "Overview", icon: LayoutDashboardIcon, active: true },
  { label: "Events", icon: CalendarDaysIcon },
  { label: "Guestlists", icon: UsersIcon, badge: "128" },
  { label: "Items", icon: TicketIcon },
];

const dashboardSidebar = (
  <Sidebar>
    <SidebarHeader>
      <div className="flex items-center gap-2 px-2 py-1.5">
        <div className="flex size-7 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground text-xs">
          NE
        </div>
        <div className="grid leading-tight">
          <span className="font-medium text-sm">Northstar Events</span>
          <span className="text-text-3 text-xs">Operations</span>
        </div>
      </div>
    </SidebarHeader>
    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Workspace</SidebarGroupLabel>
        <SidebarMenu>
          {nav.map((item) => (
            <SidebarMenuItem key={item.label}>
              <SidebarMenuButton isActive={item.active ?? false}>
                <item.icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
              {item.badge ? (
                <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
              ) : null}
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroup>
      <SidebarGroup>
        <SidebarGroupLabel>Account</SidebarGroupLabel>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton>
              <SettingsIcon />
              <span>Settings</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
    <SidebarFooter>
      <div className="flex items-center gap-2 px-2 py-1.5">
        <div className="flex size-7 items-center justify-center rounded-full bg-secondary font-medium text-xs">
          GM
        </div>
        <div className="grid leading-tight">
          <span className="font-medium text-sm">Gijs Min</span>
          <span className="text-text-3 text-xs">Owner</span>
        </div>
      </div>
    </SidebarFooter>
  </Sidebar>
);

/** Full operator shell — navigation sidebar + an inset page (topbar + body). */
export const Dashboard: Story = {
  render: () => (
    <AppShell sidebar={dashboardSidebar}>
      <header className="flex h-12 items-center gap-2 border-border-1 border-b px-4">
        <SidebarTrigger />
        <span className="font-medium text-sm">Overview</span>
        <Badge variant="secondary" className="ml-auto">
          Live
        </Badge>
      </header>
      <div className="grid flex-1 gap-3 p-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border-1 p-4">
          <div className="text-text-3 text-xs">Checked in</div>
          <div className="font-semibold text-2xl">842</div>
        </div>
        <div className="rounded-lg border border-border-1 p-4">
          <div className="text-text-3 text-xs">Pending</div>
          <div className="font-semibold text-2xl">158</div>
        </div>
        <div className="rounded-lg border border-border-1 p-4">
          <div className="text-text-3 text-xs">Invited</div>
          <div className="font-semibold text-2xl">1,000</div>
        </div>
      </div>
    </AppShell>
  ),
};
