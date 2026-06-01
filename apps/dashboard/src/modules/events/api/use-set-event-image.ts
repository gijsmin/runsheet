import { useCallback } from "react";
import { useMutation } from "urql";
import { SetEventImageMutation } from "@/graphql/mutations/set-event-image";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Sets or clears an event's image. Pass `null` to remove. The returned event is
 * normalized by urql's cache; callers that display image data from route loaders
 * should invalidate the route after the mutation succeeds.
 */
export const useSetEventImage = (eventId: string) => {
  const [result, executeMutation] = useMutation(SetEventImageMutation);

  const setImage = useCallback(
    (fileId: string | null) =>
      executeMutation({ eventId, fileId }).then(
        unwrapMutationPayload((data) => data?.setEventImage),
      ),
    [eventId, executeMutation],
  );

  return { error: result.error, fetching: result.fetching, setImage };
};
