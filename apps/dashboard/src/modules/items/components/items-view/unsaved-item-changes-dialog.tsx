import { useTranslation } from "@runsheet/i18n";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";

export const UnsavedItemChangesDialog = ({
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
      title={t("items.dialogs.discardTitle")}
      description={t("items.dialogs.discardDescription")}
      cancelLabel={t("items.actions.keepEditing")}
      confirmLabel={t("items.actions.discardChanges")}
    />
  );
};
