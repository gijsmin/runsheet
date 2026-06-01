import { useTranslation } from "@runsheet/i18n";
import { StatusBadge as UiStatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import type { DataTableColumnDef } from "@runsheet/ui/data-table";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import { useMemo } from "react";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import type { MemberListSortKey } from "@/modules/workspaces/members/lib/member-list-filtering";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";
import { getRoleSwatchClass } from "@/modules/workspaces/members/lib/role-swatch";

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
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar role="img" aria-label={row.name}>
              <AvatarImage
                src={
                  row.kind === "member"
                    ? (row.member.user.avatar?.url ?? undefined)
                    : undefined
                }
                alt=""
              />
              <AvatarFallback style={seedToColors(row.email)}>
                {getAvatarInitials(row.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-medium leading-[1.3]">
                  {row.name}
                </span>
                {row.kind === "member" && row.member.user.id === viewerId ? (
                  <Badge
                    variant="secondary"
                    className="h-5 rounded-md bg-surface-3 px-1.5 text-or font-medium text-text-3"
                  >
                    {t("members.table.you")}
                  </Badge>
                ) : null}
              </div>
              <div className="truncate text-xxs leading-[1.3] text-text-3">
                {row.email}
              </div>
            </div>
          </div>
        ),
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

export const MemberRoleBadge = ({
  roleName,
  roleKey,
}: {
  roleName: string;
  roleKey: string | null;
}) => (
  <Badge
    variant="outline"
    className="h-6 gap-1.5 rounded-md border-border-1 bg-surface px-2.5 text-xxs font-medium text-foreground shadow-xs"
  >
    <span
      className={cn("size-1.5 rounded-full", getRoleSwatchClass(roleKey))}
      aria-hidden="true"
    />
    {roleName}
  </Badge>
);

export const MemberStatusBadge = ({
  status,
}: {
  status: MembersListRow["status"];
}) => {
  const t = useTranslation();
  const isActive = status === "active";

  return (
    <UiStatusBadge
      label={
        isActive ? t("members.table.active") : t("members.table.pendingInvite")
      }
      tone={isActive ? "success" : "warning"}
      variant="outline"
      className="h-6 px-2.5 text-or shadow-xs"
    />
  );
};

export const MemberEventAccessCell = ({
  eventAccess,
  eventAccessCount,
  roleName,
}: {
  eventAccess: MembersListRow["eventAccess"];
  eventAccessCount: number;
  roleName: string;
}) => {
  const t = useTranslation();
  if (eventAccess === "all-events") {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <EventAccessSwatches count={3} />
        <div className="min-w-0">
          <div className="truncate text-xs font-medium">
            {t("members.table.allEvents")}
          </div>
          <div className="truncate text-or text-text-3">
            {t("members.table.eventAccessViaRole", {
              roleName,
            })}
          </div>
        </div>
      </div>
    );
  }
  if (eventAccess === "specific-events") {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <EventAccessSwatches count={Math.min(eventAccessCount, 2)} />
        <div className="min-w-0">
          <div className="truncate text-xs font-medium">
            {t("members.table.specificEvents", {
              count: eventAccessCount,
            })}
          </div>
        </div>
      </div>
    );
  }
  if (eventAccess === "unavailable") {
    return (
      <div className="min-w-0">
        <div className="truncate text-xs text-text-3">
          {t("members.table.noEventAccess")}
        </div>
        <div className="text-or text-text-3">
          {t("members.table.grantInInspector")}
        </div>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <div className="truncate text-xs text-text-3">
        {t("members.table.noEventAccess")}
      </div>
      <div className="truncate text-or text-text-3">
        {t("members.table.grantInInspector")}
      </div>
    </div>
  );
};

const EventAccessSwatches = ({ count }: { count: number }) => {
  const swatches = ["bg-status-purple", "bg-brand", "bg-status-orange"].slice(
    0,
    Math.max(1, count),
  );

  return (
    <div className="flex shrink-0 -space-x-1.5" aria-hidden="true">
      {swatches.map((className) => (
        <span
          key={className}
          className={cn(
            "block h-5 w-5 rounded-md border border-background shadow-sm dark:border-surface",
            className,
          )}
        />
      ))}
    </div>
  );
};

const getRoleKey = (row: MembersListRow): string | null =>
  row.kind === "member" ? row.member.role.key : row.invitation.role.key;

export const MemberMobileRow = ({ row }: { row: MembersListRow }) => {
  const t = useTranslation();
  const eventAccessLabel =
    row.eventAccess === "all-events"
      ? t("members.table.allEvents")
      : row.eventAccess === "specific-events"
        ? t("members.table.specificEvents", {
            count: row.eventAccessCount,
          })
        : row.eventAccess === "unavailable"
          ? "-"
          : t("members.table.noEventAccess");

  return (
    <div className="flex min-w-0 items-start gap-3">
      <Avatar role="img" aria-label={row.name}>
        <AvatarImage
          src={
            row.kind === "member"
              ? (row.member.user.avatar?.url ?? undefined)
              : undefined
          }
          alt=""
        />
        <AvatarFallback style={seedToColors(row.email)}>
          {getAvatarInitials(row.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <div className="truncate font-medium">{row.name}</div>
          <Badge
            variant="secondary"
            className={cn(
              "shrink-0",
              row.kind === "member"
                ? "bg-status-green-soft text-status-green-fg"
                : "bg-brand-soft text-brand-soft-fg",
            )}
          >
            {row.kind === "member"
              ? t("members.table.active")
              : t("members.table.pendingInvite")}
          </Badge>
        </div>
        <div className="truncate text-xs text-text-3">{row.email}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge variant="outline">{row.roleName}</Badge>
          <span className="text-xs text-text-3">{eventAccessLabel}</span>
        </div>
      </div>
    </div>
  );
};

export const getErrorDescription = (
  error: unknown,
  t: ReturnType<typeof useTranslation>,
): string => {
  const appError = coerceAppError(error);
  return appError
    ? t(getSafeAppErrorMessageKey(appError))
    : t("members.list.errorDescription");
};
