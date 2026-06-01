import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateEventMutation } from "@/graphql/mutations/update-event";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type UpdateEventInput = VariablesOf<typeof UpdateEventMutation>["input"];

/**
 * Updates an existing event's identity fields. The returned event is normalized
 * by urql's cache for query consumers; callers that depend on TanStack loader
 * data should invalidate the route after shell-visible changes.
 */
export const useUpdateEvent = (eventId: string) => {
  const [result, executeMutation] = useMutation(UpdateEventMutation);

  const mutate = useCallback(
    (input: UpdateEventInput) =>
      executeMutation({ eventId, input }).then(
        unwrapMutationPayload((data) => data?.updateEvent),
      ),
    [eventId, executeMutation],
  );

  return { error: result.error, fetching: result.fetching, mutate };
};
