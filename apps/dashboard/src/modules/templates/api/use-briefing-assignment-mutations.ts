import { useCallback, useState } from "react";
import { useMutation } from "urql";
import { ClearTemplateAssignmentMutation } from "@/graphql/mutations/clear-template-assignment";
import { SetTemplateAssignmentMutation } from "@/graphql/mutations/set-template-assignment";
import { BriefingAssignmentsQuery } from "@/graphql/queries/briefing-assignments";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { urqlClient } from "@/lib/urql-client";

const BRIEFING_PAGE = "BRIEFING_PAGE" as const;

/**
 * Briefing-slot mutations for the assignment matrix. Always targets
 * `BRIEFING_PAGE` and a guestlist slot (no segmentId): `setAssignment` with a
 * non-null `templateId` assigns it, with `null` disables (opt-out);
 * `clearAssignment` removes the slot row. Each call refetches the matrix query
 * network-only so the UI reflects the persisted resolution (mirrors
 * `use-template-mutations`).
 */
export const useBriefingAssignmentMutations = ({
  eventId,
}: {
  eventId: string;
}) => {
  const [, setAssignment] = useMutation(SetTemplateAssignmentMutation);
  const [, clearAssignment] = useMutation(ClearTemplateAssignmentMutation);
  const [fetching, setFetching] = useState(false);

  const refresh = useCallback(
    () =>
      urqlClient
        .query(
          BriefingAssignmentsQuery,
          { eventId },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [eventId],
  );

  const withRefresh = useCallback(
    async <T>(operation: Promise<T>): Promise<T> => {
      setFetching(true);
      try {
        const value = await operation;
        await refresh();
        return value;
      } finally {
        setFetching(false);
      }
    },
    [refresh],
  );

  return {
    fetching,
    /** Assign a template (non-null id) or disable the slot (null id). */
    setAssignment: useCallback(
      (guestlistId: string, templateId: string | null) =>
        withRefresh(
          setAssignment({
            eventId,
            input: {
              templateType: BRIEFING_PAGE,
              guestlistId,
              ...(templateId === null ? {} : { templateId }),
            },
          }).then(unwrapMutationPayload((data) => data?.setTemplateAssignment)),
        ),
      [setAssignment, eventId, withRefresh],
    ),
    /** Remove the slot row (revert to "not set"). */
    clearAssignment: useCallback(
      (guestlistId: string) =>
        withRefresh(
          clearAssignment({
            eventId,
            templateType: BRIEFING_PAGE,
            guestlistId,
          }).then(
            unwrapMutationPayload((data) => data?.clearTemplateAssignment),
          ),
        ),
      [clearAssignment, eventId, withRefresh],
    ),
  };
};
