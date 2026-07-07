import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { MemberAvatar } from "@/modules/workspaces/members/components/members-list-table/cells";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";

export const MemberMobileRow = ({ row }: { row: MembersListRow }) => {
  const t = useTranslation();
  const eventAccessLabel =
    row.eventAccess === "all-events"
      ? t("members.table.allEvents")
      : row.eventAccess === "specific-events"
        ? t(
            row.eventAccessCount === 1
              ? "members.table.specificEventsOne"
              : "members.table.specificEvents",
            { count: row.eventAccessCount },
          )
        : row.eventAccess === "unavailable"
          ? "-"
          : t("members.table.noEventAccess");

  return (
    <div className="flex min-w-0 items-start gap-3">
      <MemberAvatar row={row} />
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
