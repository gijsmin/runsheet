import type { AttendeeRelationType } from "@runsheet/validation";
import { useCallback } from "react";
import { useMutation } from "urql";
import { AddRelatedAttendeeMutation } from "@/graphql/mutations/add-related-attendee";
import { RemoveRelatedAttendeeMutation } from "@/graphql/mutations/remove-related-attendee";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * The relation is a controlled key set at the app level (the GraphQL field stays
 * a nullable `String`). Narrowing `relationType` to `AttendeeRelationType` here
 * keeps an arbitrary string — including a translated label — from type-checking
 * at the call site; the API enforces the same set server-side.
 */
export type AddRelatedAttendeeInput = Omit<
  VariablesOf<typeof AddRelatedAttendeeMutation>["input"],
  "relationType"
> & {
  // Mirrors the generated optionality (no explicit `| undefined`) so it stays
  // assignable to the GraphQL variables under `exactOptionalPropertyTypes`.
  relationType?: AttendeeRelationType | null;
};

/**
 * Related-attendee mutations (Overview tab). Each returns the updated
 * `Attendee` (so the related collection patches in place) and throws an
 * `AppError` on failure; the consuming surface maps it to `toast.error`.
 */
export const useRelatedAttendeeMutations = () => {
  const [, addRelated] = useMutation(AddRelatedAttendeeMutation);
  const [, removeRelated] = useMutation(RemoveRelatedAttendeeMutation);

  return {
    addRelatedAttendee: useCallback(
      (attendeeId: string, input: AddRelatedAttendeeInput) =>
        addRelated({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.addRelatedAttendee),
        ),
      [addRelated],
    ),
    removeRelatedAttendee: useCallback(
      (attendeeId: string, relatedAttendeeId: string) =>
        removeRelated({ attendeeId, relatedAttendeeId }).then(
          unwrapMutationPayload((data) => data?.removeRelatedAttendee),
        ),
      [removeRelated],
    ),
  };
};
