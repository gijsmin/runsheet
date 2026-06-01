import { useQuery } from "urql";
import { EventMembershipOptionsQuery } from "@/graphql/queries/event-membership-options";
import type { ResultOf } from "@/lib/graphql";

type EventMembershipOptionsResult = ResultOf<
  typeof EventMembershipOptionsQuery
>;

export type EventMemberOption =
  EventMembershipOptionsResult["eventMemberOptions"][number];
export type EventRoleOption =
  EventMembershipOptionsResult["eventRoleOptions"][number];

/** Loads active workspace members and grantable event roles for membership dialogs. */
export const useEventMembershipOptions = (eventId: string | null) => {
  const [result, reexecuteQuery] = useQuery({
    query: EventMembershipOptionsQuery,
    variables: { eventId: eventId ?? "" },
    pause: !eventId,
  });

  return {
    members: result.data?.eventMemberOptions ?? [],
    roles: result.data?.eventRoleOptions ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
