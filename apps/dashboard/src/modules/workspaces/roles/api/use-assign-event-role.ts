import { useGrantEventMembership } from "@/modules/workspaces/members/api/use-grant-event-membership";

/** Assigns an event-scope role by delegating to the existing grantEventMembership mutation. */
export const useAssignEventRole = useGrantEventMembership;
