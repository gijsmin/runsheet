import { useQuery } from "urql";
import type { EventSettingsMembershipRowFragment } from "@/graphql/fragments/event-settings-membership-row";
import { EventMembershipsQuery } from "@/graphql/queries/event-memberships";
import type { FragmentOf } from "@/lib/graphql";

export type EventMembershipRecord = FragmentOf<
  typeof EventSettingsMembershipRowFragment
>;

/**
 * Lists the explicit memberships for one event. The backend gates the
 * event-filtered list behind `event.members.manage`, so callers must restrict
 * this surface to managers. Paused until both ids resolve.
 */
export const useEventMembershipsQuery = (
  workspaceId: string | null,
  eventId: string | null,
) => {
  const [result, reexecuteQuery] = useQuery({
    query: EventMembershipsQuery,
    variables: {
      workspaceId: workspaceId ?? "",
      filter: { eventId: eventId ?? "" },
    },
    pause: !workspaceId || !eventId,
  });

  return {
    memberships: result.data?.eventMemberships ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
