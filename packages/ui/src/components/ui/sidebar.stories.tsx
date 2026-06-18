import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  SettingsIcon,
  TicketIcon,
  UsersIcon,
} from "lucide-react";
import { Badge } from "./badge";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "./sidebar";

const meta = {
  title: "UI/Primitives/Sidebar",
  component: Sidebar,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

const nav = [
  { label: "Overview", icon: LayoutDashboardIcon, active: true },
  { label: "Events", icon: CalendarDaysIcon },
  { label: "Guestlists", icon: UsersIcon, badge: "128" },
  { label: "Items", icon: TicketIcon },
];

/** Full operator shell: navigation sidebar + inset content area. */
export const DashboardShell: Story = {
  render: () => (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-1.5">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">
              NE
            </div>
            <div className="grid leading-tight">
              <span className="text-sm font-medium">Northstar Events</span>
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
            <div className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-medium">
              GM
            </div>
            <div className="grid leading-tight">
              <span className="text-sm font-medium">Gijs Min</span>
              <span className="text-text-3 text-xs">Owner</span>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b border-border-1 px-4">
          <SidebarTrigger />
          <span className="text-sm font-medium">Overview</span>
          <Badge variant="secondary" className="ml-auto">
            Live
          </Badge>
        </header>
        <div className="p-4 text-text-2 text-sm">
          Workspace content renders here, beside the navigation sidebar.
        </div>
      </SidebarInset>
    </SidebarProvider>
  ),
};
