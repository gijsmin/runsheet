import { useCallback } from "react";
import { useMutation, useQuery } from "urql";
import { ArchiveCustomFieldMutation } from "@/graphql/mutations/archive-custom-field";
import { ArchiveGuestlistMutation } from "@/graphql/mutations/archive-guestlist";
import { CreateCustomFieldMutation } from "@/graphql/mutations/create-custom-field";
import { CreateGuestlistMutation } from "@/graphql/mutations/create-guestlist";
import { ReorderCustomFieldsMutation } from "@/graphql/mutations/reorder-custom-fields";
import { ReorderGuestlistsMutation } from "@/graphql/mutations/reorder-guestlists";
import { RestoreCustomFieldMutation } from "@/graphql/mutations/restore-custom-field";
import { RestoreGuestlistMutation } from "@/graphql/mutations/restore-guestlist";
import { UpdateCustomFieldMutation } from "@/graphql/mutations/update-custom-field";
import { UpdateGuestlistMutation } from "@/graphql/mutations/update-guestlist";
import { GuestlistsQuery } from "@/graphql/queries/guestlists";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf, VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type GuestlistRecord = ResultOf<
  typeof GuestlistsQuery
>["guestlists"][number];
export type CustomFieldRecord = GuestlistRecord["customFields"][number];
export type GuestlistsFilter = VariablesOf<typeof GuestlistsQuery>["filter"];
export type CreateGuestlistInput = VariablesOf<
  typeof CreateGuestlistMutation
>["input"];
export type UpdateGuestlistInput = VariablesOf<
  typeof UpdateGuestlistMutation
>["input"];
export type CreateCustomFieldInput = VariablesOf<
  typeof CreateCustomFieldMutation
>["input"];
export type UpdateCustomFieldInput = VariablesOf<
  typeof UpdateCustomFieldMutation
>["input"];

export const useGuestlists = (
  eventId: string,
  filter: GuestlistsFilter,
  options: { paused?: boolean } = {},
) => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: GuestlistsQuery,
    variables: { eventId, ...(filter === undefined ? {} : { filter }) },
    pause: options.paused === true || eventId.length === 0,
  });

  return {
    guestlists: data?.guestlists ?? [],
    error: extractAppError(error),
    fetching,
    refetch,
  };
};

export const useGuestlistMutations = (eventId: string) => {
  const [, createGuestlist] = useMutation(CreateGuestlistMutation);
  const [, updateGuestlist] = useMutation(UpdateGuestlistMutation);
  const [, archiveGuestlist] = useMutation(ArchiveGuestlistMutation);
  const [, restoreGuestlist] = useMutation(RestoreGuestlistMutation);
  const [, reorderGuestlists] = useMutation(ReorderGuestlistsMutation);

  return {
    createGuestlist: useCallback(
      (input: VariablesOf<typeof CreateGuestlistMutation>["input"]) =>
        createGuestlist({ eventId, input }).then(
          unwrapMutationPayload((data) => data?.createGuestlist),
        ),
      [createGuestlist, eventId],
    ),
    updateGuestlist: useCallback(
      (
        guestlistId: string,
        input: VariablesOf<typeof UpdateGuestlistMutation>["input"],
      ) =>
        updateGuestlist({ guestlistId, input }).then(
          unwrapMutationPayload((data) => data?.updateGuestlist),
        ),
      [updateGuestlist],
    ),
    archiveGuestlist: useCallback(
      (guestlistId: string) =>
        archiveGuestlist({ guestlistId }).then(
          unwrapMutationPayload((data) => data?.archiveGuestlist),
        ),
      [archiveGuestlist],
    ),
    restoreGuestlist: useCallback(
      (guestlistId: string) =>
        restoreGuestlist({ guestlistId }).then(
          unwrapMutationPayload((data) => data?.restoreGuestlist),
        ),
      [restoreGuestlist],
    ),
    reorderGuestlists: useCallback(
      (guestlistIds: string[]) =>
        reorderGuestlists({ eventId, input: { guestlistIds } }).then(
          unwrapMutationPayload((data) => data?.reorderGuestlists),
        ),
      [eventId, reorderGuestlists],
    ),
  };
};

export const useCustomFieldMutations = () => {
  const [, createCustomField] = useMutation(CreateCustomFieldMutation);
  const [, updateCustomField] = useMutation(UpdateCustomFieldMutation);
  const [, archiveCustomField] = useMutation(ArchiveCustomFieldMutation);
  const [, restoreCustomField] = useMutation(RestoreCustomFieldMutation);
  const [, reorderCustomFields] = useMutation(ReorderCustomFieldsMutation);

  return {
    createCustomField: useCallback(
      (
        guestlistId: string,
        input: VariablesOf<typeof CreateCustomFieldMutation>["input"],
      ) =>
        createCustomField({ guestlistId, input }).then(
          unwrapMutationPayload((data) => data?.createCustomField),
        ),
      [createCustomField],
    ),
    updateCustomField: useCallback(
      (
        customFieldId: string,
        input: VariablesOf<typeof UpdateCustomFieldMutation>["input"],
      ) =>
        updateCustomField({ customFieldId, input }).then(
          unwrapMutationPayload((data) => data?.updateCustomField),
        ),
      [updateCustomField],
    ),
    archiveCustomField: useCallback(
      (customFieldId: string) =>
        archiveCustomField({ customFieldId }).then(
          unwrapMutationPayload((data) => data?.archiveCustomField),
        ),
      [archiveCustomField],
    ),
    restoreCustomField: useCallback(
      (customFieldId: string) =>
        restoreCustomField({ customFieldId }).then(
          unwrapMutationPayload((data) => data?.restoreCustomField),
        ),
      [restoreCustomField],
    ),
    reorderCustomFields: useCallback(
      (guestlistId: string, customFieldIds: string[]) =>
        reorderCustomFields({ guestlistId, input: { customFieldIds } }).then(
          unwrapMutationPayload((data) => data?.reorderCustomFields),
        ),
      [reorderCustomFields],
    ),
  };
};
