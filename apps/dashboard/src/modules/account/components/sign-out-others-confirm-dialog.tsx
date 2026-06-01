import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";

type SignOutOthersConfirmDialogProps = {
  open: boolean;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Neutral confirmation for revoking all non-current sessions. */
export const SignOutOthersConfirmDialog = ({
  open,
  isSubmitting,
  onCancel,
  onConfirm,
}: SignOutOthersConfirmDialogProps) => {
  const t = useTranslation();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={t("account.sessions.confirm.signOutAllOthers.title")}
      description={t("account.sessions.confirm.signOutAllOthers.body")}
      cancelLabel={t("common.cancel")}
      confirmLabel={t("account.sessions.revokeAllOthers")}
      confirming={isSubmitting}
      onConfirm={onConfirm}
    />
  );
};
