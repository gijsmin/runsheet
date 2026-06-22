import { useQuery } from "urql";
import { EventBriefingTemplatesQuery } from "@/graphql/queries/event-briefing-templates";

/** A selectable briefing-page template option (active, same-event). */
export type BriefingTemplateOption = { id: string; name: string };

/** Active, same-event `briefing_page` templates for the briefing selector. */
export const useBriefingTemplatesQuery = ({
  workspaceSlug,
  eventSlug,
  pause,
}: {
  workspaceSlug: string;
  eventSlug: string;
  pause?: boolean | undefined;
}) =>
  useQuery({
    query: EventBriefingTemplatesQuery,
    variables: { workspaceSlug, eventSlug },
    pause: pause === true,
  });
