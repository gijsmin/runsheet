import { useTranslation } from "@runsheet/i18n";
import { toast } from "sonner";
import {
  type CreateItemInput,
  type UpdateItemInput,
  useItemMutations,
} from "@/modules/items/api/use-item-mutations";
import { mapItemError } from "@/modules/items/lib/item-detail-form";

type UseItemListPageActionsArgs = {
  eventId: string;
  workspaceSlug: string;
  eventSlug: string;
  goItems: (itemId?: string) => void;
};

export const useItemListPageActions = ({
  eventId,
  workspaceSlug,
  eventSlug,
  goItems,
}: UseItemListPageActionsArgs) => {
  const t = useTranslation();
  const itemMutations = useItemMutations({
    eventId,
    workspaceSlug,
    eventSlug,
    itemsFilter: { includeArchived: true },
  });

  const handleMutationError = (error: unknown) => {
    const mapped = mapItemError(error, t);
    toast.error(
      mapped.form ??
        mapped.name ??
        mapped.availability ??
        mapped.quantityLimit ??
        mapped.perDateLimits ??
        mapped.guestlists ??
        t("items.errors.unknown"),
    );
  };

  const reorderItems = async (itemIds: string[]) => {
    try {
      await itemMutations.reorderItems(itemIds);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveItem = async (itemId: string) => {
    try {
      await itemMutations.archiveItem(itemId);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreItem = async (itemId: string) => {
    try {
      await itemMutations.restoreItem(itemId);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const createItem = async (input: CreateItemInput) => {
    const created = await itemMutations.createItem(input);
    if (created) {
      goItems(created.id);
    } else {
      goItems();
    }
  };

  const updateItem = async (itemId: string, input: UpdateItemInput) => {
    await itemMutations.updateItem(itemId, input);
  };

  return {
    archiveItem,
    createItem,
    reorderItems,
    restoreItem,
    updateItem,
  };
};
