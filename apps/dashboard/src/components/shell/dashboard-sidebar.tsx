import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@runsheet/ui/components/ui/sidebar";
import type { WorkspaceSection } from "@/components/shell/route-shell/types";
import { SidebarNav } from "@/components/shell/sidebar-nav";
import type { ShellMembership, ShellUser } from "@/components/shell/types";
import { UserMenu } from "@/components/shell/user-menu";
import { WorkspaceSwitcher } from "@/components/shell/workspace-switcher";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

type DashboardSidebarProps = {
  activeSection: WorkspaceSection;
  memberships: readonly ShellMembership[];
  user: ShellUser;
  workspace: ActiveWorkspace;
};

/** Workspace sidebar composed from the shared shadcn sidebar primitive. */
export const DashboardSidebar = ({
  activeSection,
  memberships,
  user,
  workspace,
}: DashboardSidebarProps) => (
  <Sidebar>
    <SidebarHeader>
      <WorkspaceSwitcher
        activeWorkspace={workspace}
        memberships={memberships}
      />
    </SidebarHeader>
    <SidebarContent>
      <SidebarNav activeSection={activeSection} workspace={workspace} />
    </SidebarContent>
    <SidebarFooter className="border-sidebar-border border-t pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <UserMenu user={user} />
    </SidebarFooter>
  </Sidebar>
);
