import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdatePartnerContactMutation } from "@/graphql/mutations/update-partner-contact";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type UpdatePartnerContactInput = VariablesOf<
  typeof UpdatePartnerContactMutation
>["input"];

/**
 * Updates a partner contact. Resolves to the updated `PartnerContact` and throws
 * an `AppError` on failure via `unwrapMutationPayload`; the consuming surface
 * maps it to `toast.error`.
 */
export const useUpdatePartnerContact = () => {
  const [result, executeMutation] = useMutation(UpdatePartnerContactMutation);

  const updatePartnerContact = useCallback(
    (contactId: string, input: UpdatePartnerContactInput) =>
      executeMutation({ contactId, input }).then(
        unwrapMutationPayload((data) => data?.updatePartnerContact),
      ),
    [executeMutation],
  );

  return {
    updatePartnerContact,
    fetching: result.fetching,
    error: result.error,
  };
};
