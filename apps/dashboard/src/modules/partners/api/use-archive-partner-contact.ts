import { useCallback } from "react";
import { useMutation } from "urql";
import { ArchivePartnerContactMutation } from "@/graphql/mutations/archive-partner-contact";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Archives a partner contact. Resolves to the archived `PartnerContact` and
 * throws an `AppError` on failure via `unwrapMutationPayload`; the consuming
 * surface maps it to `toast.error` and refetches the partner detail.
 */
export const useArchivePartnerContact = () => {
  const [result, executeMutation] = useMutation(ArchivePartnerContactMutation);

  const archivePartnerContact = useCallback(
    (contactId: string) =>
      executeMutation({ contactId }).then(
        unwrapMutationPayload((data) => data?.archivePartnerContact),
      ),
    [executeMutation],
  );

  return {
    archivePartnerContact,
    fetching: result.fetching,
    error: result.error,
  };
};
