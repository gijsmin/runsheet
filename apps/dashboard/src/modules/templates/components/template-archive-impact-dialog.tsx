import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";

/**
 * Archive-impact confirmation: shown before archiving a briefing template that is
 * still referenced by one or more guestlist slots. Warns that those guestlists
 * fall back to a less-specific template or no briefing, and only archives on
 * confirm. Unreferenced templates skip this dialog entirely (handled by caller).
 */
export const TemplateArchiveImpactDialog = ({
  open,
  referencedByCount,
  confirming,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  referencedByCount: number;
  confirming: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslation();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="destructive"
      title={t("templates.dialogs.archiveImpactTitle")}
      description={t("templates.dialogs.archiveImpactDescription", {
        count: referencedByCount,
      })}
      confirmLabel={t("templates.dialogs.archiveImpactConfirm")}
      confirmingLabel={t("templates.dialogs.archiveImpactConfirming")}
      cancelLabel={t("templates.dialogs.archiveImpactCancel")}
      confirming={confirming}
      onConfirm={onConfirm}
    />
  );
};
