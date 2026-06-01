import { useCallback } from "react";
import { useMutation } from "urql";
import { CreatePartnerContactMutation } from "@/graphql/mutations/create-partner-contact";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreatePartnerContactInput = VariablesOf<
  typeof CreatePartnerContactMutation
>["input"];

/**
 * Creates a partner contact. Resolves to the created `PartnerContact` and throws
 * an `AppError` on failure via `unwrapMutationPayload`; the consuming surface
 * maps it to `toast.error` and refetches the partner detail.
 */
export const useCreatePartnerContact = () => {
  const [result, executeMutation] = useMutation(CreatePartnerContactMutation);

  const createPartnerContact = useCallback(
    (partnerId: string, input: CreatePartnerContactInput) =>
      executeMutation({ partnerId, input }).then(
        unwrapMutationPayload((data) => data?.createPartnerContact),
      ),
    [executeMutation],
  );

  return {
    createPartnerContact,
    fetching: result.fetching,
    error: result.error,
  };
};
