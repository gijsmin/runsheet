import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { Trash2Icon } from "lucide-react";
import { CompactSelect } from "@/components/drawer/drawer-section";
import {
  eventSwatchClassName,
  formatEventDateLabel,
} from "@/modules/events/lib/format-event-display";
import { getRoleChangeOptionsForMembership } from "@/modules/workspaces/access/lib/event-access-options";
import type {
  EventAccessRoleOption,
  MemberEventAccessMember,
} from "@/modules/workspaces/members/components/member-event-access-card/types";

type EventMembership = MemberEventAccessMember["eventMemberships"][number];

export const MemberEventAccessMembershipList = ({
  busy,
  eventRoles,
  member,
  canManageEvent,
  onChangeRole,
  onRevoke,
}: {
  busy: boolean;
  eventRoles: readonly EventAccessRoleOption[];
  member: MemberEventAccessMember;
  canManageEvent: (eventId: string) => boolean;
  onChangeRole: (membership: EventMembership, nextRoleId: string) => void;
  onRevoke: (membershipId: string) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="overflow-hidden rounded-lg border border-border-1 bg-surface">
      {member.eventMemberships.length === 0 ? (
        <div className="px-3 py-5 text-center text-xs text-text-3">
          {t("members.eventAccess.none")}
        </div>
      ) : (
        member.eventMemberships.map((membership) => (
          <MemberEventAccessMembershipRow
            key={membership.id}
            busy={busy}
            canManage={canManageEvent(membership.event.id)}
            eventRoles={eventRoles}
            member={member}
            membership={membership}
            onChangeRole={onChangeRole}
            onRevoke={onRevoke}
          />
        ))
      )}
    </div>
  );
};

const MemberEventAccessMembershipRow = ({
  busy,
  canManage,
  eventRoles,
  member,
  membership,
  onChangeRole,
  onRevoke,
}: {
  busy: boolean;
  canManage: boolean;
  eventRoles: readonly EventAccessRoleOption[];
  member: MemberEventAccessMember;
  membership: EventMembership;
  onChangeRole: (membership: EventMembership, nextRoleId: string) => void;
  onRevoke: (membershipId: string) => void;
}) => {
  const t = useTranslation();
  const roleOptionsForMembership = getRoleChangeOptionsForMembership(
    eventRoles,
    member.eventMemberships,
    membership,
  );
  return (
    <div className="grid grid-cols-[22px_minmax(0,1fr)_176px_28px] items-center gap-3 border-border-1 border-b px-3 py-2.5 last:border-b-0">
      <span
        className={cn(
          "size-[22px] rounded-md",
          eventSwatchClassName(membership.event.id),
        )}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div className="truncate text-xs font-medium">
          {membership.event.name}
        </div>
        <div className="truncate text-or text-text-3">
          {formatEventDateLabel(membership.event)}
        </div>
      </div>
      {canManage ? (
        <CompactSelect
          ariaLabel={t("members.eventAccess.roleLabel")}
          value={membership.role.id}
          valueLabel={membership.role.name}
          options={roleOptionsForMembership}
          disabled={busy}
          className="w-full"
          onValueChange={(nextRoleId) => onChangeRole(membership, nextRoleId)}
        />
      ) : (
        <div className="text-xs text-text-3">{membership.role.name}</div>
      )}
      {canManage ? (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="size-7 text-text-3 hover:text-destructive"
          onClick={() => onRevoke(membership.id)}
        >
          <Trash2Icon aria-hidden="true" />
          <span className="sr-only">{t("members.eventAccess.revoke")}</span>
        </Button>
      ) : (
        <span aria-hidden="true" />
      )}
    </div>
  );
};
