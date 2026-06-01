import { useTranslation } from "@runsheet/i18n";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  getAvatarInitials,
} from "@runsheet/ui/components/ui/avatar";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { seedToColors } from "@runsheet/ui/lib/seed";
import { Link } from "@tanstack/react-router";
import { DEFAULT_MEMBER_LIST_FILTERS } from "@/modules/workspaces/members/lib/member-list-filtering";
import {
  formatEventDateRange,
  getUserName,
} from "@/modules/workspaces/roles/lib/role-detail-formatting";

type AssignedUser = {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: { url?: string | null } | null;
};

/** Row in the workspace-scope assigned members list. */
export const AssignedMemberRow = ({
  workspaceSlug,
  member,
}: {
  workspaceSlug: string;
  member: { id: string; user: AssignedUser };
}) => {
  const t = useTranslation();
  const name = getUserName(member.user);
  return (
    <Link
      to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
      params={{
        workspaceSlug,
        drawerSegment: member.id,
        drawerDetailSegment: undefined,
        drawerTabSegment: undefined,
      }}
      search={DEFAULT_MEMBER_LIST_FILTERS}
      className="flex items-center gap-3 px-4 py-3 hover:bg-hover"
    >
      <Avatar role="img" aria-label={name}>
        <AvatarImage src={member.user.avatar?.url ?? undefined} alt="" />
        <AvatarFallback style={seedToColors(member.user.email)}>
          {getAvatarInitials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        <span className="block truncate text-xs text-text-3">
          {member.user.email}
        </span>
      </span>
      <Badge variant="secondary">
        {t("roles.assignedUsers.workspacePill")}
      </Badge>
    </Link>
  );
};

/** Row in the workspace-scope pending-invitations list. */
export const AssignedInvitationRow = ({
  workspaceSlug,
  invitation,
}: {
  workspaceSlug: string;
  invitation: { id: string; email: string };
}) => {
  const t = useTranslation();
  return (
    <Link
      to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
      params={{
        workspaceSlug,
        drawerSegment: "invitations",
        drawerDetailSegment: invitation.id,
        drawerTabSegment: undefined,
      }}
      search={DEFAULT_MEMBER_LIST_FILTERS}
      className="flex items-center gap-3 px-4 py-3 hover:bg-hover"
    >
      <Avatar role="img" aria-label={invitation.email}>
        <AvatarImage alt="" />
        <AvatarFallback style={seedToColors(invitation.email)}>
          {getAvatarInitials(invitation.email)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{invitation.email}</span>
      </span>
      <Badge variant="secondary">
        {t("roles.assignedUsers.pendingInvite")}
      </Badge>
    </Link>
  );
};

/** Row in the event-scope assigned-event-memberships list. */
export const AssignedEventMembershipRow = ({
  workspaceSlug,
  membership,
}: {
  workspaceSlug: string;
  membership: {
    id: string;
    event: { name: string; dates?: readonly { startsAt: string | Date }[] };
    workspaceMember: { id: string; user: AssignedUser };
  };
}) => {
  const t = useTranslation();
  const name = getUserName(membership.workspaceMember.user);
  return (
    <Link
      to="/$workspaceSlug/members/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
      params={{
        workspaceSlug,
        drawerSegment: membership.workspaceMember.id,
        drawerDetailSegment: undefined,
        drawerTabSegment: undefined,
      }}
      search={DEFAULT_MEMBER_LIST_FILTERS}
      className="flex items-center gap-3 px-4 py-3 hover:bg-hover"
    >
      <Avatar role="img" aria-label={name}>
        <AvatarImage
          src={membership.workspaceMember.user.avatar?.url ?? undefined}
          alt=""
        />
        <AvatarFallback
          style={seedToColors(membership.workspaceMember.user.email)}
        >
          {getAvatarInitials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        <span className="block truncate text-xs text-text-3">
          {membership.workspaceMember.user.email}
        </span>
        <span className="block truncate text-xs text-text-3">
          {membership.event.name}
        </span>
        <span className="block truncate text-xs text-text-3">
          {formatEventDateRange(membership.event.dates) ||
            t("roles.assignedUsers.eventDateUnavailable")}
        </span>
      </span>
      <Badge variant="secondary">{t("roles.assignedUsers.eventPill")}</Badge>
    </Link>
  );
};
