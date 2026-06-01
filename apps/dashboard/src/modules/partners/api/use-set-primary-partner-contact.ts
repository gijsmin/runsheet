import { useCallback } from "react";
import { useMutation } from "urql";
import { SetPrimaryPartnerContactMutation } from "@/graphql/mutations/set-primary-partner-contact";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Marks a partner contact as primary (demoting any prior primary). Resolves to
 * the updated `PartnerContact` and throws an `AppError` on failure via
 * `unwrapMutationPayload`; the consuming surface maps it to `toast.error` and
 * refetches the partner detail.
 */
export const useSetPrimaryPartnerContact = () => {
  const [result, executeMutation] = useMutation(
    SetPrimaryPartnerContactMutation,
  );

  const setPrimaryPartnerContact = useCallback(
    (contactId: string) =>
      executeMutation({ contactId }).then(
        unwrapMutationPayload((data) => data?.setPrimaryPartnerContact),
      ),
    [executeMutation],
  );

  return {
    setPrimaryPartnerContact,
    fetching: result.fetching,
    error: result.error,
  };
};
