import { useRouter } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { useMutation } from "urql";
import { ArchiveEventMutation } from "@/graphql/mutations/archive-event";
import { DeleteEventMutation } from "@/graphql/mutations/delete-event";
import { RestoreEventMutation } from "@/graphql/mutations/restore-event";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export const useEventLifecycle = (eventId: string) => {
  const router = useRouter();
  const [archiveResult, archiveMutation] = useMutation(ArchiveEventMutation);
  const [restoreResult, restoreMutation] = useMutation(RestoreEventMutation);
  const [deleteResult, deleteMutation] = useMutation(DeleteEventMutation);

  const invalidate = useCallback(async () => {
    await router.invalidate();
  }, [router]);

  const archive = useCallback(
    () =>
      archiveMutation({ eventId })
        .then(unwrapMutationPayload((data) => data?.archiveEvent))
        .then(async (event) => {
          await invalidate();
          return event;
        }),
    [archiveMutation, eventId, invalidate],
  );

  const restore = useCallback(
    () =>
      restoreMutation({ eventId })
        .then(unwrapMutationPayload((data) => data?.restoreEvent))
        .then(async (event) => {
          await invalidate();
          return event;
        }),
    [restoreMutation, eventId, invalidate],
  );

  const remove = useCallback(
    () =>
      deleteMutation({ eventId })
        .then(unwrapMutationPayload((data) => data?.deleteEvent))
        .then(async (event) => {
          await invalidate();
          return event;
        }),
    [deleteMutation, eventId, invalidate],
  );

  return useMemo(
    () => ({
      archive,
      restore,
      remove,
      fetching:
        archiveResult.fetching ||
        restoreResult.fetching ||
        deleteResult.fetching,
      error: archiveResult.error ?? restoreResult.error ?? deleteResult.error,
    }),
    [
      archive,
      archiveResult.error,
      archiveResult.fetching,
      deleteResult.error,
      deleteResult.fetching,
      remove,
      restore,
      restoreResult.error,
      restoreResult.fetching,
    ],
  );
};
