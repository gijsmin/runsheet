import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition, useMemo } from "react";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { MembersListPage } from "@/modules/workspaces/members/components/members-list-page";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";
import {
  type MembersListSearch,
  parseMembersListSearch,
} from "@/modules/workspaces/members/lib/members-list-search";
import {
  type MembersDrawerRoute,
  parseMembersDrawerRoute,
} from "@/modules/workspaces/members/lib/parse-member-route";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
)({
  validateSearch: (search: Record<string, unknown>): MembersListSearch =>
    parseMembersListSearch(search),
  search: {
    // The parent _app route contributes an optional `account` key, which
    // narrows TanStack's PickOptional to only that key. Pin TOptionalProps
    // to MembersListSearch so the filter defaults remain strippable.
    middlewares: [
      stripSearchParams<MembersListSearch, MembersListSearch>(
        DEFAULT_MEMBER_LIST_FILTERS,
      ),
    ],
  },
  staticData: {
    workspaceSection: "members",
    routeShell: {
      title: translate("shell.breadcrumbs.members"),
      surface: "workspace",
    },
  },
  component: WorkspaceMembersRoute,
});

function WorkspaceMembersRoute() {
  const workspace = useActiveWorkspace();
  const search = Route.useSearch();
  const {
    workspaceSlug,
    drawerSegment,
    drawerDetailSegment,
    drawerTabSegment,
  } = Route.useParams();
  const navigate = Route.useNavigate();
  const { authenticatedApp } = Route.useRouteContext();
  const drawerRoute = useMemo(
    () =>
      parseMembersDrawerRoute({
        drawerSegment,
        drawerDetailSegment,
        drawerTabSegment,
      }),
    [drawerDetailSegment, drawerSegment, drawerTabSegment],
  );

  return (
    <MembersListPage
      workspace={workspace}
      viewerId={authenticatedApp.me.id}
      search={search}
      selectedRowId={getSelectedRowId(drawerRoute)}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
      drawer={{
        drawerRoute,
        onClose: () => {
          navigate({
            to: "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
            params: {
              workspaceSlug,
              drawerSegment: undefined,
              drawerDetailSegment: undefined,
              drawerTabSegment: undefined,
            },
            search: (current) => ({
              search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
              roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
              status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
              eventAccess:
                current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
              sort: current.sort ?? DEFAULT_MEMBER_LIST_FILTERS.sort,
              dir: current.dir ?? DEFAULT_MEMBER_LIST_FILTERS.dir,
            }),
            replace: true,
          });
        },
        onInvitationReplaced: (nextInvitationId, tab) => {
          navigate({
            to: "/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
            params: {
              workspaceSlug,
              drawerSegment: "invitations",
              drawerDetailSegment: nextInvitationId,
              drawerTabSegment: tab === "activity" ? "activity" : undefined,
            },
            search: (current) => ({
              search: current.search ?? DEFAULT_MEMBER_LIST_FILTERS.search,
              roleId: current.roleId ?? DEFAULT_MEMBER_LIST_FILTERS.roleId,
              status: current.status ?? DEFAULT_MEMBER_LIST_FILTERS.status,
              eventAccess:
                current.eventAccess ?? DEFAULT_MEMBER_LIST_FILTERS.eventAccess,
              sort: current.sort ?? DEFAULT_MEMBER_LIST_FILTERS.sort,
              dir: current.dir ?? DEFAULT_MEMBER_LIST_FILTERS.dir,
            }),
            replace: true,
          });
        },
      }}
    />
  );
}

const getSelectedRowId = (drawerRoute: MembersDrawerRoute): string | null => {
  if (drawerRoute.kind === "member") {
    return `member:${drawerRoute.workspaceMembershipId}`;
  }
  if (drawerRoute.kind === "invitation") {
    return `invitation:${drawerRoute.invitationId}`;
  }
  return null;
};
