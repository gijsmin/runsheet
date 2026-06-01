import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { UrlSlugPreview } from "@/components/data-display/url-slug-preview";

type SlugChangeConfirmDialogProps = {
  isSubmitting?: boolean | undefined;
  newSlug: string;
  oldSlug: string;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
};

/** Neutral confirmation dialog for changing a workspace's URL slug. */
export const SlugChangeConfirmDialog = ({
  isSubmitting,
  newSlug,
  oldSlug,
  onCancel,
  onConfirm,
  open,
}: SlugChangeConfirmDialogProps) => {
  const t = useTranslation();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
      title={t("workspaceSettings.identity.slug.confirmDialog.title")}
      description={t("workspaceSettings.identity.slug.confirmDialog.body")}
      cancelLabel={t("workspaceSettings.identity.slug.confirmDialog.cancel")}
      confirmLabel={t("workspaceSettings.identity.slug.confirmDialog.confirm")}
      confirming={isSubmitting}
      onConfirm={onConfirm}
    >
      <UrlSlugPreview
        prefix="app.runsheet.events/"
        currentLabel={t(
          "workspaceSettings.identity.slug.confirmDialog.currentUrl",
        )}
        currentSlug={oldSlug}
        newLabel={t("workspaceSettings.identity.slug.confirmDialog.newUrl")}
        newSlug={newSlug}
        showFullUrlTitle
      />

      <p className="text-xs leading-5 text-text-3">
        {t(
          "workspaceSettings.identity.slug.confirmDialog.invitationLinksUnaffected",
        )}
      </p>
    </ConfirmDialog>
  );
};
