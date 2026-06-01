import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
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
  useSidebar,
} from "@runsheet/ui/components/ui/sidebar";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useRouter } from "@tanstack/react-router";
import { BadgeCheckIcon, LogOutIcon, MoreHorizontalIcon } from "lucide-react";
import type { ShellUser } from "@/components/shell/types";
import { openAccountDialog } from "@/modules/account/lib/account-dialog-router";
import { useLogout } from "@/modules/auth/api/use-logout";

type UserMenuProps = {
  user: ShellUser;
};

/** Sidebar footer account menu for the authenticated viewer. */
export const UserMenu = ({ user }: UserMenuProps) => {
  const t = useTranslation();
  const { isMobile } = useSidebar();
  const { logout, fetching } = useLogout();
  const router = useRouter();
  const displayName = getUserDisplayName(user);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label={t("shell.userMenu.label")}
                className="data-[popup-open]:bg-sidebar-accent data-[popup-open]:text-sidebar-accent-foreground"
              />
            }
          >
            <SeededAvatar
              name={displayName}
              seed={user.id}
              imageUrl={user.avatar?.url}
              className="rounded-full"
            />
            <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              <span className="truncate text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
            <MoreHorizontalIcon
              aria-hidden="true"
              className="ml-auto text-text-3"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
            className="min-w-56 rounded-lg"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="min-w-0 p-0 font-normal">
                <span className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <SeededAvatar
                    name={displayName}
                    seed={user.id}
                    imageUrl={user.avatar?.url}
                    className="rounded-full"
                  />
                  <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium text-foreground">
                      {displayName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </span>
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => {
                  void openAccountDialog(router, "profile");
                }}
              >
                <BadgeCheckIcon aria-hidden="true" />
                <span>{t("shell.userMenu.account")}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                variant="destructive"
                disabled={fetching}
                onClick={() => void logout()}
              >
                {fetching ? (
                  <Spinner aria-hidden="true" />
                ) : (
                  <LogOutIcon aria-hidden="true" />
                )}
                {fetching
                  ? t("shell.userMenu.signingOut")
                  : t("shell.userMenu.signOut")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

const getUserDisplayName = (user: ShellUser): string => {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return fullName || user.email;
};
