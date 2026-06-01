import { useTranslation } from "@runsheet/i18n";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { cn } from "@runsheet/ui/lib/utils";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";

type EventMembershipRowProps = {
  membership: EventMembershipRecord;
  canMutate: boolean;
  busy: boolean;
  onChangeRole: (membership: EventMembershipRecord) => void;
  onRevoke: (membership: EventMembershipRecord) => void;
};

/** A single explicit event member row with design-matched metadata and actions. */
export const EventMembershipRow = ({
  membership,
  canMutate,
  busy,
  onChangeRole,
  onRevoke,
}: EventMembershipRowProps) => {
  const t = useTranslation();
  const user = membership.workspaceMember.user;
  const name = formatUserName(user);
  const grantedBy = membership.createdBy
    ? formatUserName(membership.createdBy)
    : t("events.settings.memberships.grantedBySystem");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_36px] gap-x-3 gap-y-2 border-border-1 border-t px-4 py-3 first:border-t-0 md:grid-cols-[minmax(0,1.55fr)_180px_minmax(0,1fr)_36px] md:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar role="img" aria-label={name}>
          <AvatarImage src={user.avatar?.url ?? undefined} alt="" />
          <AvatarFallback style={seedToColors(user.id)}>
            {getAvatarInitials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="truncate font-medium text-foreground text-sm leading-5">
            {name}
          </div>
          <div className="truncate text-text-3 text-xs leading-5">
            {user.email}
          </div>
        </div>
      </div>

      <div className="justify-self-end md:order-4">
        {canMutate ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  aria-label={t("events.settings.memberships.actionsLabel")}
                  className="size-8 text-text-3 hover:text-foreground"
                />
              }
            >
              <MoreHorizontalIcon aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => onChangeRole(membership)}>
                <PencilIcon aria-hidden="true" />
                {t("events.settings.memberships.menu.changeRole")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onRevoke(membership)}
              >
                <Trash2Icon aria-hidden="true" />
                {t("events.settings.memberships.menu.revokeAccess")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <div className="col-span-2 md:order-2 md:col-span-1">
        <EventRolePill role={membership.role} />
      </div>

      <div className="col-span-2 min-w-0 text-text-3 text-xs leading-5 md:order-3 md:col-span-1">
        <div className="truncate">
          {t("events.settings.memberships.grantedBy", { name: grantedBy })}
        </div>
        <div className="truncate">{formatGrantedAt(membership.createdAt)}</div>
      </div>
    </div>
  );
};

type RolePillRole = {
  key?: string | null | undefined;
  name: string;
};

export const EventRolePill = ({ role }: { role: RolePillRole }) => {
  const tone = getRoleTone(role);
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 rounded-full px-2.5 font-medium text-xxs",
        tone.className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", tone.dotClassName)} />
      {role.name}
    </Badge>
  );
};

type NamedUser = {
  firstName?: string | null | undefined;
  lastName?: string | null | undefined;
  email?: string | null | undefined;
};

export function formatUserName(user: NamedUser): string {
  const full = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return full || user.email || "";
}

function formatGrantedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

const getRoleTone = (role: RolePillRole) => {
  switch (role.key) {
    case "event_manager":
      return {
        className:
          "border-status-purple/30 bg-status-purple-soft text-status-purple-fg",
        dotClassName: "bg-status-purple-fg",
      };
    case "checkin_staff":
    case "guestlist_manager":
      return {
        className:
          "border-status-green/30 bg-status-green-soft text-status-green-fg",
        dotClassName: "bg-status-green-fg",
      };
    case "viewer":
      return {
        className: "border-border bg-muted text-text-2",
        dotClassName: "bg-text-3",
      };
    default:
      return {
        className: "border-border bg-secondary text-secondary-foreground",
        dotClassName: "bg-text-3",
      };
  }
};
