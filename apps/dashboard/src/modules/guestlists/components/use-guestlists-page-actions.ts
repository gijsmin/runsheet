import { useTranslation } from "@runsheet/i18n";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import {
  type CreateCustomFieldInput,
  type CreateGuestlistInput,
  type UpdateCustomFieldInput,
  type UpdateGuestlistInput,
  useCustomFieldMutations,
  useGuestlistMutations,
} from "@/modules/guestlists/api/use-guestlists";
import { parsePlanLimitError } from "@/modules/workspaces/billing/lib/plan-limit-error";

type GuestlistsPageActionsArgs = {
  eventId: string;
  selectedGuestlistId: string | null;
  refetchGuestlists: () => void;
  goGuestlists: (guestlistId?: string) => void;
};

export const useGuestlistsPageActions = ({
  eventId,
  selectedGuestlistId,
  refetchGuestlists,
  goGuestlists,
}: GuestlistsPageActionsArgs) => {
  const t = useTranslation();
  const guestlistMutations = useGuestlistMutations(eventId);
  const fieldMutations = useCustomFieldMutations();

  const handleMutationError = (error: unknown) => {
    const planError = parsePlanLimitError(coerceAppError(error));
    if (planError) {
      toast.error(t("guestlists.plan.limitToast"));
      return;
    }
    toast.error(t("guestlists.errors.unknown"));
  };

  const reorderGuestlists = async (guestlistIds: string[]) => {
    try {
      // No post-reorder refetch: the mutation returns the reordered guestlists
      // with fresh `sortOrder`, which graphcache normalizes into the cached list
      // so it re-sorts on its own (reorder never changes usage). Refetching only
      // replayed the same order after a round-trip (the flash this removes).
      await guestlistMutations.reorderGuestlists(guestlistIds);
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveGuestlist = async (guestlistId: string) => {
    try {
      await guestlistMutations.archiveGuestlist(guestlistId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreGuestlist = async (guestlistId: string) => {
    try {
      await guestlistMutations.restoreGuestlist(guestlistId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const createGuestlist = async (input: CreateGuestlistInput) => {
    const created = await guestlistMutations.createGuestlist(input);
    refetchGuestlists();
    if (created) {
      goGuestlists(created.id);
    } else {
      goGuestlists();
    }
  };

  const updateGuestlist = async (
    guestlistId: string,
    input: UpdateGuestlistInput,
  ) => {
    await guestlistMutations.updateGuestlist(guestlistId, input);
    refetchGuestlists();
  };

  const createCustomField = async (input: CreateCustomFieldInput) => {
    if (!selectedGuestlistId) return;
    await fieldMutations.createCustomField(selectedGuestlistId, input);
    refetchGuestlists();
  };

  const updateCustomField = async (
    customFieldId: string,
    input: UpdateCustomFieldInput,
  ) => {
    await fieldMutations.updateCustomField(customFieldId, input);
    refetchGuestlists();
  };

  const archiveCustomField = async (fieldId: string) => {
    try {
      await fieldMutations.archiveCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const restoreCustomField = async (fieldId: string) => {
    try {
      await fieldMutations.restoreCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  const archiveCustomFieldFromDrawer = async (fieldId: string) => {
    try {
      await fieldMutations.archiveCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
      throw error;
    }
  };

  const restoreCustomFieldFromDrawer = async (fieldId: string) => {
    try {
      await fieldMutations.restoreCustomField(fieldId);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
      throw error;
    }
  };

  const reorderCustomFields = async (fieldIds: string[]) => {
    if (!selectedGuestlistId) return;
    try {
      await fieldMutations.reorderCustomFields(selectedGuestlistId, fieldIds);
      refetchGuestlists();
    } catch (error) {
      handleMutationError(error);
    }
  };

  return {
    archiveCustomField,
    archiveCustomFieldFromDrawer,
    archiveGuestlist,
    createCustomField,
    createGuestlist,
    reorderCustomFields,
    reorderGuestlists,
    restoreCustomField,
    restoreCustomFieldFromDrawer,
    restoreGuestlist,
    updateCustomField,
    updateGuestlist,
  };
};
