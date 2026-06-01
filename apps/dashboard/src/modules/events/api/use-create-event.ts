import { useCallback } from "react";
import { useMutation } from "urql";
import { CreateEventMutation } from "@/graphql/mutations/create-event";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type CreateEventInput = VariablesOf<typeof CreateEventMutation>["input"];

export const useCreateEvent = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(CreateEventMutation);

  const mutate = useCallback(
    (input: CreateEventInput) =>
      executeMutation({ workspaceId, input }).then(
        unwrapMutationPayload((data) => data?.createEvent),
      ),
    [executeMutation, workspaceId],
  );

  return { error: result.error, fetching: result.fetching, mutate };
};
