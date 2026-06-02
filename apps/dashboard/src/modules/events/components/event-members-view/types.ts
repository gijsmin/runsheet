import type { EventRoleOption } from "@/modules/events/api/use-event-membership-options";
import type { EventMembershipRecord } from "@/modules/events/api/use-event-memberships-query";
import type { mapEventMembershipSettingsError } from "@/modules/events/lib/event-membership-error-map";
import type { EventRoleChangeRetryPlan } from "@/modules/workspaces/members/lib/event-role-change-plan";

export type EventMembersReadOnlyReason = "archived" | "permission";

export type RoleChangeSubmitResult =
  | { kind: "changed" }
  | { kind: "partial-failure"; retryInput: EventRoleChangeRetryPlan };

export type EventMembersViewProps = {
  eventName: string;
  memberships: readonly EventMembershipRecord[];
  fetching: boolean;
  loadError: unknown;
  canMutate: boolean;
  readOnlyReason: EventMembersReadOnlyReason | null;
  busy: boolean;
  candidateMembers: ReturnType<
    typeof import("@/modules/events/api/use-event-membership-options").useEventMembershipOptions
  >["members"];
  loadingOptions: boolean;
  optionsError: unknown;
  rolesForMember: (memberId: string) => EventRoleOption[];
  rolesForChangingMember: EventRoleOption[];
  addOpen: boolean;
  changing: EventMembershipRecord | null;
  removing: EventMembershipRecord | null;
  retryGrant: EventRoleChangeRetryPlan | null;
  retryGrantErrorKey: ReturnType<typeof mapEventMembershipSettingsError> | null;
  addDisabled: boolean;
  onOpenAdd: () => void;
  onCloseAdd: () => void;
  onGrant: (memberId: string, roleId: string) => Promise<void>;
  onCloseChange: () => void;
  onSelectForChange: (membership: EventMembershipRecord) => void;
  onChangeRole: (
    membership: EventMembershipRecord,
    nextRoleId: string,
  ) => Promise<RoleChangeSubmitResult>;
  onCloseRevoke: () => void;
  onSelectForRevoke: (membership: EventMembershipRecord) => void;
  onRevoke: (membership: EventMembershipRecord) => Promise<void>;
  onRetryGrant: (input: EventRoleChangeRetryPlan) => Promise<void>;
  onRetryGrantFailed: (caught: unknown) => void;
  onRetryLoad: () => void;
};
