import { useCallback } from "react";
import { useMutation } from "urql";
import { ArchivePartnerMutation } from "@/graphql/mutations/archive-partner";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Archives a partner. Resolves to the archived `Partner` and throws an
 * `AppError` on failure via `unwrapMutationPayload`; the consuming surface maps
 * it to `toast.error` and refetches the list.
 */
export const useArchivePartner = () => {
  const [result, executeMutation] = useMutation(ArchivePartnerMutation);

  const archivePartner = useCallback(
    (partnerId: string) =>
      executeMutation({ partnerId }).then(
        unwrapMutationPayload((data) => data?.archivePartner),
      ),
    [executeMutation],
  );

  return { archivePartner, fetching: result.fetching, error: result.error };
};
