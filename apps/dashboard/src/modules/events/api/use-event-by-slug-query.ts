import { useQuery } from "urql";
import { EventBySlugQuery } from "@/graphql/queries/event-by-slug";
import { urqlClient } from "@/lib/urql-client";

export const loadEventBySlug = async ({
  workspaceSlug,
  eventSlug,
}: {
  workspaceSlug: string;
  eventSlug: string;
}) => {
  const result = await urqlClient
    .query(EventBySlugQuery, {
      workspaceSlug,
      eventSlug,
    })
    .toPromise();

  return {
    event: result.data?.eventBySlug ?? null,
  };
};

export const useEventBySlugQuery = ({
  workspaceSlug,
  eventSlug,
  pause,
}: {
  workspaceSlug: string;
  eventSlug: string;
  pause?: boolean | undefined;
}) =>
  useQuery({
    query: EventBySlugQuery,
    variables: {
      workspaceSlug,
      eventSlug,
    },
    ...(pause === undefined ? {} : { pause }),
  });
