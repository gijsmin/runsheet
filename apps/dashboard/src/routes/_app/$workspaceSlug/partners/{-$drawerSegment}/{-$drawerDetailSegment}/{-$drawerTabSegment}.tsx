import { translate } from "@runsheet/i18n";
import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { startTransition, useMemo } from "react";
import { PartnersListPage } from "@/modules/partners/components/partners-list-page";
import {
  DEFAULT_PARTNERS_LIST_SEARCH,
  type PartnersDrawerRoute,
  type PartnersListSearch,
  parsePartnersDrawerRoute,
  parsePartnersListSearch,
} from "@/modules/partners/lib/parse-partner-route";
import { useActiveWorkspace } from "@/modules/workspaces/context/workspace-context";

export const Route = createFileRoute(
  "/_app/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
)({
  validateSearch: (search: Record<string, unknown>): PartnersListSearch =>
    parsePartnersListSearch(search),
  search: {
    // The parent _app route contributes an optional `account` key, which
    // narrows TanStack's PickOptional to only that key. Pin TOptionalProps to
    // PartnersListSearch so the filter defaults remain strippable.
    middlewares: [
      stripSearchParams<PartnersListSearch, PartnersListSearch>(
        DEFAULT_PARTNERS_LIST_SEARCH,
      ),
    ],
  },
  staticData: {
    workspaceSection: "partners",
    routeShell: {
      title: translate("partners.list.title"),
      surface: "workspace",
    },
  },
  component: WorkspacePartnersRoute,
});

function WorkspacePartnersRoute() {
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
      parsePartnersDrawerRoute({
        drawerSegment,
        drawerDetailSegment,
        drawerTabSegment,
      }),
    [drawerDetailSegment, drawerSegment, drawerTabSegment],
  );

  const navigateDrawer = (params: {
    drawerSegment?: string;
    drawerDetailSegment?: string;
    drawerTabSegment?: string;
  }) => {
    navigate({
      to: "/$workspaceSlug/partners/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
      params: {
        workspaceSlug,
        drawerSegment: params.drawerSegment,
        drawerDetailSegment: params.drawerDetailSegment,
        drawerTabSegment: params.drawerTabSegment,
      },
      search: (current) => current,
      replace: true,
    });
  };

  return (
    <PartnersListPage
      workspace={workspace}
      search={search}
      selectedRowId={getSelectedRowId(drawerRoute)}
      onSearchChange={(nextSearch) => {
        startTransition(() => {
          navigate({ search: nextSearch, replace: true });
        });
      }}
      drawer={{
        drawerRoute,
        onClose: () => navigateDrawer({}),
        onOpenCreate: () => navigateDrawer({ drawerSegment: "new" }),
        onOpenDetail: (partnerId) =>
          navigateDrawer({ drawerSegment: partnerId }),
        onOpenTab: (partnerId, tab) =>
          navigateDrawer(
            tab === "details"
              ? { drawerSegment: partnerId }
              : { drawerSegment: partnerId, drawerDetailSegment: tab },
          ),
        onOpenEdit: (partnerId) =>
          navigateDrawer({
            drawerSegment: partnerId,
            drawerDetailSegment: "edit",
          }),
        onOpenCreateContact: (partnerId) =>
          navigateDrawer({
            drawerSegment: partnerId,
            drawerDetailSegment: "contacts",
            drawerTabSegment: "new",
          }),
        onOpenEditContact: (partnerId, contactId) =>
          navigateDrawer({
            drawerSegment: partnerId,
            drawerDetailSegment: "contacts",
            drawerTabSegment: contactId,
          }),
      }}
    />
  );
}

const getSelectedRowId = (drawerRoute: PartnersDrawerRoute): string | null =>
  drawerRoute.kind === "partner" ||
  drawerRoute.kind === "editPartner" ||
  drawerRoute.kind === "createContact" ||
  drawerRoute.kind === "editContact"
    ? drawerRoute.partnerId
    : null;
