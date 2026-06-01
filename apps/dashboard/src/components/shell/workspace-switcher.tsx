import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@runsheet/ui/components/ui/sidebar";
import { Link, useRouter } from "@tanstack/react-router";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useId } from "react";
import { WorkspaceAvatar } from "@/components/data-display/workspace-avatar";
import type { ShellMembership } from "@/components/shell/types";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { splitWorkspaceMemberships } from "@/modules/workspaces/lib/workspace-selection";

type WorkspaceSwitcherProps = {
  activeWorkspace: ActiveWorkspace;
  memberships: readonly ShellMembership[];
};

/** Sidebar header control for switching between active workspace memberships. */
export const WorkspaceSwitcher = ({
  activeWorkspace,
  memberships,
}: WorkspaceSwitcherProps) => {
  const t = useTranslation();
  const router = useRouter();
  const closedDescriptionId = useId();
  const { activeMemberships, closedOwnerMemberships } =
    splitWorkspaceMemberships(memberships);

  const goToWorkspace = (membership: ShellMembership) => {
    writeLastWorkspaceSlug(membership.workspace.slug, {
      deactivatedAt: membership.workspace.deactivatedAt,
    });
    router.history.push(routes.workspaceEvents(membership.workspace.slug));
  };

  const goToClosedWorkspace = (slug: string) => {
    router.history.push(routes.workspaceClosed(slug));
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                aria-label={t("shell.workspaceSwitcher.label")}
                className="data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
              />
            }
          >
            <WorkspaceAvatar workspace={activeWorkspace} size="sm" />
            <span className="min-w-0 flex-1 truncate font-medium">
              {activeWorkspace.name}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className="ml-auto text-text-3"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="bottom" align="start" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                {t("shell.workspaceSwitcher.changeWorkspace")}
              </DropdownMenuLabel>
              {activeMemberships.map((membership) => {
                const selected =
                  membership.workspace.slug === activeWorkspace.slug;
                return (
                  <DropdownMenuItem
                    key={membership.id}
                    onClick={() => goToWorkspace(membership)}
                    className="min-w-0"
                  >
                    <WorkspaceAvatar
                      workspace={membership.workspace}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {membership.workspace.name}
                    </span>
                    {selected && <CheckIcon aria-hidden="true" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
            {closedOwnerMemberships.length > 0 ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {t("shell.workspaceSwitcher.closedWorkspaces")}
                  </DropdownMenuLabel>
                  <span id={closedDescriptionId} className="sr-only">
                    {t("shell.workspaceSwitcher.closedDescription")}
                  </span>
                  {closedOwnerMemberships.map((membership) => (
                    <DropdownMenuItem
                      key={membership.id}
                      onClick={() =>
                        goToClosedWorkspace(membership.workspace.slug)
                      }
                      aria-describedby={closedDescriptionId}
                      className="min-w-0"
                    >
                      <WorkspaceAvatar
                        workspace={membership.workspace}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {membership.workspace.name}
                      </span>
                      <Badge
                        variant="secondary"
                        className="ml-2 border-status-yellow/30 bg-status-yellow-soft text-status-yellow-fg"
                      >
                        {t("shell.workspaceSwitcher.closedBadge")}
                      </Badge>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                className="min-w-0"
                render={<Link to="/workspaces/new" />}
              >
                {t("shell.workspaceSwitcher.createWorkspace")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};
