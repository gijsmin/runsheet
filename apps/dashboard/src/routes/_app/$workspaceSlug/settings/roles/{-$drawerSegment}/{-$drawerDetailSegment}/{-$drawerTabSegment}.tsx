import { translate } from "@runsheet/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { RoleCreatePane } from "@/modules/workspaces/roles/components/role-create-drawer";
import { RoleDetailPane } from "@/modules/workspaces/roles/components/role-detail-drawer";
import { RolesSettingsPage } from "@/modules/workspaces/roles/components/roles-settings-page";
import {
  parseRolesDrawerRoute,
  type RolesDrawerRoute,
} from "@/modules/workspaces/roles/lib/parse-role-route";

type RolesSearch = {
  scope?: "workspace" | "event";
};

export const Route = createFileRoute(
  "/_app/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
)({
  validateSearch: (search: Record<string, unknown>): RolesSearch =>
    search.scope === "event" || search.scope === "workspace"
      ? { scope: search.scope }
      : {},
  staticData: {
    workspaceSection: "roles",
    routeShell: {
      title: translate("roles.list.title"),
      surface: "workspace",
    },
  },
  component: RolesRoute,
});

function RolesRoute() {
  const workspace = useActiveWorkspace();
  const search = Route.useSearch();
  const {
    workspaceSlug,
    drawerSegment,
    drawerDetailSegment,
    drawerTabSegment,
  } = Route.useParams();
  const navigate = Route.useNavigate();
  const drawerRoute = useMemo(
    () =>
      parseRolesDrawerRoute({
        drawerSegment,
        drawerDetailSegment,
        drawerTabSegment,
      }),
    [drawerDetailSegment, drawerSegment, drawerTabSegment],
  );
  const close = () => {
    navigate({
      to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
      params: {
        workspaceSlug,
        drawerSegment: undefined,
        drawerDetailSegment: undefined,
        drawerTabSegment: undefined,
      },
      search: (current) => current,
      replace: true,
    });
  };

  const detailPane =
    drawerRoute.kind === "create" ? (
      <RoleCreatePane
        workspace={workspace}
        initialScope={search.scope}
        onClose={close}
      />
    ) : drawerRoute.kind === "duplicate" ? (
      <RoleCreatePane
        workspace={workspace}
        sourceId={drawerRoute.sourceId}
        onClose={close}
      />
    ) : drawerRoute.kind === "detail" ? (
      <RoleDetailPane
        workspace={workspace}
        roleId={drawerRoute.roleId}
        tab={drawerRoute.tab}
        onClose={close}
      />
    ) : null;

  return (
    <RolesSettingsPage
      workspace={workspace}
      selectedRoleId={getSelectedRoleId(drawerRoute)}
      detailPane={detailPane}
      detailActive={drawerRoute.kind !== "list"}
    />
  );
}

const getSelectedRoleId = (drawerRoute: RolesDrawerRoute): string | null => {
  if (drawerRoute.kind === "detail") return drawerRoute.roleId;
  if (drawerRoute.kind === "duplicate") return drawerRoute.sourceId;
  return null;
};
