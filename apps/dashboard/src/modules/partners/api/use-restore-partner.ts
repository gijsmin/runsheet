import { useCallback } from "react";
import { useMutation } from "urql";
import { RestorePartnerMutation } from "@/graphql/mutations/restore-partner";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Restores an archived partner. Resolves to the restored `Partner` and throws
 * an `AppError` on failure via `unwrapMutationPayload`; the consuming surface
 * maps it to `toast.error` and refetches the list.
 */
export const useRestorePartner = () => {
  const [result, executeMutation] = useMutation(RestorePartnerMutation);

  const restorePartner = useCallback(
    (partnerId: string) =>
      executeMutation({ partnerId }).then(
        unwrapMutationPayload((data) => data?.restorePartner),
      ),
    [executeMutation],
  );

  return { restorePartner, fetching: result.fetching, error: result.error };
};
