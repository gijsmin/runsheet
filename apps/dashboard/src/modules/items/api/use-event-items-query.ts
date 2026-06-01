import { useQuery } from "urql";
import { EventItemsQuery } from "@/graphql/queries/event-items";
import type { VariablesOf } from "@/lib/graphql";

export type EventItemsFilter = VariablesOf<
  typeof EventItemsQuery
>["itemsFilter"];

export const useEventItemsQuery = ({
  workspaceSlug,
  eventSlug,
  eventId,
  itemsFilter,
  pause,
}: {
  workspaceSlug: string;
  eventSlug: string;
  eventId: string;
  itemsFilter?: EventItemsFilter | undefined;
  pause?: boolean | undefined;
}) =>
  useQuery({
    query: EventItemsQuery,
    variables: {
      workspaceSlug,
      eventSlug,
      eventId,
      ...(itemsFilter === undefined ? {} : { itemsFilter }),
    },
    pause: pause === true,
  });
