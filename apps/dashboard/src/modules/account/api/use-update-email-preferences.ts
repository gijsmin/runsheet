import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateEmailPreferencesMutation } from "@/graphql/mutations/update-email-preferences";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type UpdateEmailPreferencesInput = VariablesOf<
  typeof UpdateEmailPreferencesMutation
>["input"];

/** Updates configurable transactional email preferences for the viewer. */
export const useUpdateEmailPreferences = () => {
  const [result, executeMutation] = useMutation(UpdateEmailPreferencesMutation);
  const mutate = useCallback(
    (input: UpdateEmailPreferencesInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.updateEmailPreferences),
      ),
    [executeMutation],
  );
  return { error: result.error, fetching: result.fetching, mutate };
};
