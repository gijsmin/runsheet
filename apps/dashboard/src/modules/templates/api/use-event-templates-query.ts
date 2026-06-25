import { useQuery } from "urql";
import { EventTemplatesQuery } from "@/graphql/queries/event-templates";
import type { VariablesOf } from "@/lib/graphql";

export type EventTemplatesFilter = VariablesOf<
  typeof EventTemplatesQuery
>["templatesFilter"];

export const useEventTemplatesQuery = ({
  workspaceSlug,
  eventSlug,
  templatesFilter,
  pause,
}: {
  workspaceSlug: string;
  eventSlug: string;
  templatesFilter?: EventTemplatesFilter | undefined;
  pause?: boolean | undefined;
}) =>
  useQuery({
    query: EventTemplatesQuery,
    variables: {
      workspaceSlug,
      eventSlug,
      ...(templatesFilter === undefined ? {} : { templatesFilter }),
    },
    pause: pause === true,
  });
