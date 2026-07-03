import { useCallback, useState } from "react";
import { useMutation } from "urql";
import { ArchiveItemMutation } from "@/graphql/mutations/archive-item";
import { CreateItemMutation } from "@/graphql/mutations/create-item";
import { ReorderItemsMutation } from "@/graphql/mutations/reorder-items";
import { RestoreItemMutation } from "@/graphql/mutations/restore-item";
import { UpdateItemMutation } from "@/graphql/mutations/update-item";
import { EventItemsQuery } from "@/graphql/queries/event-items";
import type { ResultOf, VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { urqlClient } from "@/lib/urql-client";

export type ItemRecord = NonNullable<
  ResultOf<typeof EventItemsQuery>["eventBySlug"]
>["items"][number];

type ItemsFilter = VariablesOf<typeof EventItemsQuery>["itemsFilter"];
export type CreateItemInput = VariablesOf<typeof CreateItemMutation>["input"];
export type UpdateItemInput = VariablesOf<typeof UpdateItemMutation>["input"];

type UseItemMutationsArgs = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
  itemsFilter?: ItemsFilter | undefined;
};

export const useItemMutations = ({
  eventId,
  workspaceSlug,
  eventSlug,
  itemsFilter,
}: UseItemMutationsArgs) => {
  const [, createItem] = useMutation(CreateItemMutation);
  const [, updateItem] = useMutation(UpdateItemMutation);
  const [, archiveItem] = useMutation(ArchiveItemMutation);
  const [, restoreItem] = useMutation(RestoreItemMutation);
  const [, reorderItems] = useMutation(ReorderItemsMutation);
  const [fetching, setFetching] = useState(false);

  const refreshEvent = useCallback(
    () =>
      urqlClient
        .query(
          EventItemsQuery,
          {
            workspaceSlug,
            eventSlug,
            eventId,
            ...(itemsFilter === undefined ? {} : { itemsFilter }),
          },
          { requestPolicy: "network-only" },
        )
        .toPromise(),
    [eventId, eventSlug, itemsFilter, workspaceSlug],
  );

  const withRefresh = useCallback(
    async <T>(operation: Promise<T>): Promise<T> => {
      setFetching(true);
      try {
        const value = await operation;
        await refreshEvent();
        return value;
      } finally {
        setFetching(false);
      }
    },
    [refreshEvent],
  );

  return {
    fetching,
    createItem: useCallback(
      (input: VariablesOf<typeof CreateItemMutation>["input"]) =>
        withRefresh(
          createItem({ eventId, input }).then(
            unwrapMutationPayload((data) => data?.createItem),
          ),
        ),
      [createItem, eventId, withRefresh],
    ),
    updateItem: useCallback(
      (
        itemId: string,
        input: VariablesOf<typeof UpdateItemMutation>["input"],
      ) =>
        withRefresh(
          updateItem({ itemId, input }).then(
            unwrapMutationPayload((data) => data?.updateItem),
          ),
        ),
      [updateItem, withRefresh],
    ),
    archiveItem: useCallback(
      (itemId: string) =>
        withRefresh(
          archiveItem({ itemId }).then(
            unwrapMutationPayload((data) => data?.archiveItem),
          ),
        ),
      [archiveItem, withRefresh],
    ),
    restoreItem: useCallback(
      (itemId: string) =>
        withRefresh(
          restoreItem({ itemId }).then(
            unwrapMutationPayload((data) => data?.restoreItem),
          ),
        ),
      [restoreItem, withRefresh],
    ),
    // No post-reorder refetch: the mutation returns the reordered items with
    // fresh `sortOrder`, which graphcache normalizes into the cached list so it
    // re-sorts on its own. Refetching only replayed the same order after a
    // round-trip (the flash this removes).
    reorderItems: useCallback(
      (itemIds: string[]) =>
        reorderItems({ eventId, input: { itemIds } }).then(
          unwrapMutationPayload((data) => data?.reorderItems),
        ),
      [eventId, reorderItems],
    ),
  };
};
