import { useCallback } from "react";
import { useMutation } from "urql";
import { RestorePartnerContactMutation } from "@/graphql/mutations/restore-partner-contact";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Restores an archived partner contact. Resolves to the restored
 * `PartnerContact` and throws an `AppError` on failure via
 * `unwrapMutationPayload`; the consuming surface maps it to `toast.error` and
 * refetches the partner detail.
 */
export const useRestorePartnerContact = () => {
  const [result, executeMutation] = useMutation(RestorePartnerContactMutation);

  const restorePartnerContact = useCallback(
    (contactId: string) =>
      executeMutation({ contactId }).then(
        unwrapMutationPayload((data) => data?.restorePartnerContact),
      ),
    [executeMutation],
  );

  return {
    restorePartnerContact,
    fetching: result.fetching,
    error: result.error,
  };
};
