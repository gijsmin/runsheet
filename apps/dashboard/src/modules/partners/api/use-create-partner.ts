import { useCallback } from "react";
import { useMutation } from "urql";
import { CreatePartnerMutation } from "@/graphql/mutations/create-partner";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreatePartnerInput = VariablesOf<
  typeof CreatePartnerMutation
>["input"];

/**
 * Creates a partner. Resolves to the created `Partner` and throws an `AppError`
 * on failure via `unwrapMutationPayload`; the consuming surface maps it to
 * `toast.error` and refetches the list.
 */
export const useCreatePartner = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(CreatePartnerMutation);

  const createPartner = useCallback(
    (input: CreatePartnerInput) =>
      executeMutation({ workspaceId, input }).then(
        unwrapMutationPayload((data) => data?.createPartner),
      ),
    [executeMutation, workspaceId],
  );

  return { createPartner, fetching: result.fetching, error: result.error };
};
