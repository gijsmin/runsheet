import { useTranslation } from "@runsheet/i18n";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";

export const UnsavedGuestlistChangesDialog = ({
  open,
  onOpenChange,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const t = useTranslation();
  return (
    <UnsavedChangesDialog
      open={open}
      onOpenChange={onOpenChange}
      onCancel={onCancel}
      onConfirm={onConfirm}
      title={t("guestlists.dialogs.discardTitle")}
      description={t("guestlists.dialogs.discardDescription")}
      cancelLabel={t("guestlists.actions.keepEditing")}
      confirmLabel={t("guestlists.actions.discardChanges")}
    />
  );
};
