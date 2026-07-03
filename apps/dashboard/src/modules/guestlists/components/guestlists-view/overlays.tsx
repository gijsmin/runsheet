import { useTranslation } from "@runsheet/i18n";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";
import type {
  CreateCustomFieldInput,
  GuestlistRecord,
  UpdateCustomFieldInput,
} from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "@/modules/guestlists/components/custom-field-drawer";
import { CustomFieldDrawer } from "@/modules/guestlists/components/custom-field-drawer";

export const GuestlistsOverlays = ({
  canManageFields,
  customFieldsEnabled,
  fieldDrawer,
  isArchived,
  pendingDiscardOpen,
  selectedGuestlist,
  onArchiveFieldFromDrawer,
  onCancelDiscard,
  onCloseFieldDrawer,
  onConfirmDiscard,
  onCreateFieldFromDrawer,
  onDiscardOpenChange,
  onRestoreFieldFromDrawer,
  onUpdateFieldFromDrawer,
}: {
  canManageFields: boolean;
  customFieldsEnabled: boolean;
  fieldDrawer: CustomFieldDrawerMode;
  isArchived: boolean;
  pendingDiscardOpen: boolean;
  selectedGuestlist: GuestlistRecord | null;
  onArchiveFieldFromDrawer: (fieldId: string) => Promise<void>;
  onCancelDiscard: () => void;
  onCloseFieldDrawer: () => void;
  onConfirmDiscard: () => void;
  onCreateFieldFromDrawer: (input: CreateCustomFieldInput) => Promise<void>;
  onDiscardOpenChange: (open: boolean) => void;
  onRestoreFieldFromDrawer: (fieldId: string) => Promise<void>;
  onUpdateFieldFromDrawer: (
    customFieldId: string,
    input: UpdateCustomFieldInput,
  ) => Promise<void>;
}) => {
  const t = useTranslation();
  const fieldDrawerCanManage =
    Boolean(selectedGuestlist) &&
    canManageFields &&
    customFieldsEnabled &&
    !isArchived &&
    selectedGuestlist?.status === "ACTIVE";

  return (
    <>
      <UnsavedChangesDialog
        open={pendingDiscardOpen}
        onOpenChange={onDiscardOpenChange}
        onCancel={onCancelDiscard}
        onConfirm={onConfirmDiscard}
        title={t("guestlists.dialogs.discardTitle")}
        description={t("guestlists.dialogs.discardDescription")}
        cancelLabel={t("guestlists.actions.keepEditing")}
        confirmLabel={t("guestlists.actions.discardChanges")}
      />

      <CustomFieldDrawer
        mode={fieldDrawer}
        canManage={fieldDrawerCanManage}
        onClose={onCloseFieldDrawer}
        onCreate={onCreateFieldFromDrawer}
        onUpdate={onUpdateFieldFromDrawer}
        onArchive={onArchiveFieldFromDrawer}
        onRestore={onRestoreFieldFromDrawer}
      />
    </>
  );
};
