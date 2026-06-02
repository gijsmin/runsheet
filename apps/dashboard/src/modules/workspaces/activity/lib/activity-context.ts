import type { ActorOption } from "@/modules/workspaces/activity/components/activity-row";
import type { ActivityFormatContext } from "@/modules/workspaces/activity/lib/activity-feed";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";

type ActivityActorRow = {
  actorLabel?: string | null;
  actorType?: string | null;
  actorUserId?: string | null;
  actorUser?: {
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
};

type ActivityMemberOption = {
  id: string;
  user: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  };
};

type ActivityFormatMember = {
  id: string;
  user: {
    email: string;
    firstName?: string | null;
    lastName?: string | null;
  };
};

type ActivityFormatInvitation = {
  id: string;
  email: string;
  role?: { id: string; name: string } | null;
};

type ActivityFormatRole = {
  id: string;
  name: string;
};

export const buildActivityActorOptions = ({
  members,
  rows,
  systemLabel,
  unknownLabel,
}: {
  members: readonly ActivityMemberOption[];
  rows: readonly ActivityActorRow[];
  systemLabel: string;
  unknownLabel: string;
}): ActorOption[] => {
  const options = new Map<string, ActorOption>();
  for (const member of members) {
    options.set(member.user.id, {
      id: member.user.id,
      label: formatUserName(member.user),
      membershipId: member.id,
    });
  }
  for (const row of rows) {
    if (!row.actorUserId || options.has(row.actorUserId)) continue;
    options.set(row.actorUserId, {
      id: row.actorUserId,
      label: formatActivityFallbackActor({ row, systemLabel, unknownLabel }),
      membershipId: null,
    });
  }
  return [...options.values()].sort((left, right) =>
    left.label.localeCompare(right.label),
  );
};

export const buildActivityFormatContext = ({
  invitations,
  members,
  roles,
}: {
  invitations: readonly ActivityFormatInvitation[];
  members: readonly ActivityFormatMember[];
  roles: readonly ActivityFormatRole[];
}): ActivityFormatContext => ({
  invitations: invitations.map((invitation) => ({
    id: invitation.id,
    email: invitation.email,
    role: invitation.role
      ? { id: invitation.role.id, name: invitation.role.name }
      : null,
  })),
  members: members.map((member) => ({
    id: member.id,
    label: formatUserName(member.user),
  })),
  roles: roles.map((role) => ({ id: role.id, name: role.name })),
});

const formatActivityFallbackActor = ({
  row,
  systemLabel,
  unknownLabel,
}: {
  row: ActivityActorRow;
  systemLabel: string;
  unknownLabel: string;
}): string => {
  if (row.actorLabel) return row.actorLabel;
  if (row.actorUser) return formatUserName(row.actorUser);
  return row.actorType === "system" ? systemLabel : unknownLabel;
};
