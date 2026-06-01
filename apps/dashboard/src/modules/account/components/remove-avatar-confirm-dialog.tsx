import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";

type RemoveAvatarConfirmDialogProps = {
  open: boolean;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * Neutral confirm dialog for removing the user's avatar. Copy from
 * `account.profile.avatar.removeConfirm.*` i18n keys.
 */
export const RemoveAvatarConfirmDialog = ({
  open,
  isSubmitting,
  onCancel,
  onConfirm,
}: RemoveAvatarConfirmDialogProps) => {
  const t = useTranslation();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={t("account.profile.avatar.removeConfirm.title")}
      description={t("account.profile.avatar.removeConfirm.body")}
      cancelLabel={t("common.cancel")}
      confirmLabel={t("account.profile.avatar.removeConfirm.confirm")}
      confirming={isSubmitting}
      onConfirm={onConfirm}
    />
  );
};
