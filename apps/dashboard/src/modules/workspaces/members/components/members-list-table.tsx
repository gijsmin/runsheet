import { useTranslation } from "@runsheet/i18n";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { useMemo } from "react";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  MemberEventAccessCell,
  MemberIdentityCell,
  MemberRoleBadge,
  MemberStatusBadge,
} from "@/modules/workspaces/members/components/members-list-table/cells";
import type { MemberListSortKey } from "@/modules/workspaces/members/lib/member-list-filtering";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";

export {
  MemberEventAccessCell,
  MemberRoleBadge,
  MemberStatusBadge,
} from "@/modules/workspaces/members/components/members-list-table/cells";
export { MemberMobileRow } from "@/modules/workspaces/members/components/members-list-table/mobile-row";

export const useMembersTableColumns = (
  viewerId: string,
): DataTableColumnDef<MembersListRow, MemberListSortKey>[] => {
  const t = useTranslation();
  return useMemo(
    () => [
      {
        id: "member",
        header: t("members.table.member"),
        sortable: true,
        sortKey: "member",
        width: "minmax(18rem,2.25fr)",
        skeleton: "media",
        cell: ({ row }) => <MemberIdentityCell row={row} viewerId={viewerId} />,
      },
      {
        id: "role",
        header: t("members.table.role"),
        sortable: true,
        sortKey: "role",
        width: "minmax(11rem,.85fr)",
        skeleton: "badge",
        cell: ({ row }) => (
          <MemberRoleBadge roleName={row.roleName} roleKey={getRoleKey(row)} />
        ),
      },
      {
        id: "eventAccess",
        header: t("members.table.eventAccess"),
        width: "minmax(15rem,1.25fr)",
        cell: ({ row }) => (
          <MemberEventAccessCell
            eventAccess={row.eventAccess}
            eventAccessCount={row.eventAccessCount}
            roleName={row.roleName}
          />
        ),
      },
      {
        id: "status",
        header: t("members.table.status"),
        width: "minmax(9rem,.65fr)",
        skeleton: "badge",
        cell: ({ row }) => <MemberStatusBadge status={row.status} />,
      },
    ],
    [t, viewerId],
  );
};

export const getMembersListRowId = (row: MembersListRow): string =>
  `${row.kind}:${row.id}`;

const getRoleKey = (row: MembersListRow): string | null =>
  row.kind === "member" ? row.member.role.key : row.invitation.role.key;

export const getErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("members.list.errorDescription");
};
