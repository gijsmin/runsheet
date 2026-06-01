import type {
  WorkspaceInvitationRow,
  WorkspaceMemberDetail,
} from "@/modules/workspaces/members/api/use-workspace-members";

export type EventAccessBucket =
  | "all-events"
  | "specific-events"
  | "no-event-access";

type MemberListEventAccess = EventAccessBucket | "unavailable";

/**
 * Maps the read-only `EventAccessSummary` payload to the three buckets the
 * members surface renders. The backend computes `allEvents` from the
 * operational-event-permission keys on the workspace role; the frontend
 * trusts that boolean and counts.
 */
export const classifyEventAccess = (summary: {
  allEvents: boolean;
  specificEventCount: number;
}): EventAccessBucket =>
  summary.allEvents
    ? "all-events"
    : summary.specificEventCount > 0
      ? "specific-events"
      : "no-event-access";

export type MembersListRow =
  | {
      kind: "member";
      id: string;
      name: string;
      email: string;
      roleId: string;
      roleName: string;
      status: "active";
      createdAt: string;
      eventAccess: MemberListEventAccess;
      eventAccessCount: number;
      member: WorkspaceMemberDetail;
    }
  | {
      kind: "invitation";
      id: string;
      name: string;
      email: string;
      roleId: string;
      roleName: string;
      status: "pending";
      createdAt: string;
      eventAccess: EventAccessBucket;
      eventAccessCount: number;
      invitation: WorkspaceInvitationRow;
    };

export const toMemberListRows = (
  members: readonly WorkspaceMemberDetail[],
  invitations: readonly WorkspaceInvitationRow[],
): MembersListRow[] => [
  ...members.map((member) => ({
    kind: "member" as const,
    id: member.id,
    name: formatUserName(member.user),
    email: member.user.email,
    roleId: member.role.id,
    roleName: member.role.name,
    status: "active" as const,
    createdAt: member.createdAt,
    eventAccess: classifyEventAccess(member.eventAccessSummary),
    eventAccessCount: member.eventAccessSummary.specificEventCount,
    member,
  })),
  ...invitations.map((invitation) => ({
    kind: "invitation" as const,
    id: invitation.id,
    name: invitation.email,
    email: invitation.email,
    roleId: invitation.role.id,
    roleName: invitation.role.name,
    status: "pending" as const,
    createdAt: invitation.createdAt,
    eventAccess: classifyEventAccess(invitation.eventAccessSummary),
    eventAccessCount: invitation.eventAccessSummary.specificEventCount,
    invitation,
  })),
];

export const formatUserName = (user: {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
}): string => {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.email;
};
