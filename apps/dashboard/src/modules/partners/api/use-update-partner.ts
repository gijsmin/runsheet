import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdatePartnerMutation } from "@/graphql/mutations/update-partner";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type UpdatePartnerInput = VariablesOf<
  typeof UpdatePartnerMutation
>["input"];

/**
 * Updates a partner. Resolves to the updated `Partner` and throws an `AppError`
 * on failure via `unwrapMutationPayload`; the consuming surface maps it to
 * `toast.error`.
 */
export const useUpdatePartner = () => {
  const [result, executeMutation] = useMutation(UpdatePartnerMutation);

  const updatePartner = useCallback(
    (partnerId: string, input: UpdatePartnerInput) =>
      executeMutation({ partnerId, input }).then(
        unwrapMutationPayload((data) => data?.updatePartner),
      ),
    [executeMutation],
  );

  return { updatePartner, fetching: result.fetching, error: result.error };
};
