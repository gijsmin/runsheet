import { useTranslation } from "@runsheet/i18n";
import { StatusBadge as UiStatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import type { MembersListRow } from "@/modules/workspaces/members/lib/member-row-model";
import { getRoleSwatchClass } from "@/modules/workspaces/members/lib/role-swatch";

export const MemberIdentityCell = ({
  row,
  viewerId,
}: {
  row: MembersListRow;
  viewerId: string;
}) => {
  const t = useTranslation();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <MemberAvatar row={row} />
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
  );
};

export const MemberAvatar = ({ row }: { row: MembersListRow }) => (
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
);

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
