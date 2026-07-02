import { useTranslation } from "@runsheet/i18n";
import { UnsavedChangesDialog } from "@/components/dialogs/unsaved-changes-dialog";

export const UnsavedTemplateChangesDialog = ({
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
      title={t("templates.dialogs.discardTitle")}
      description={t("templates.dialogs.discardDescription")}
      cancelLabel={t("templates.actions.keepEditing")}
      confirmLabel={t("templates.actions.discardChanges")}
    />
  );
};
