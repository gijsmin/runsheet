import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { UrlSlugPreview } from "@/components/data-display/url-slug-preview";

type EventSlugChangeConfirmDialogProps = {
  isSubmitting?: boolean | undefined;
  newSlug: string;
  oldSlug: string;
  onCancel: () => void;
  onConfirm: () => void;
  open: boolean;
};

/** Confirmation dialog warning that an event slug change alters future URLs (old URLs are not redirected). */
export const EventSlugChangeConfirmDialog = ({
  isSubmitting,
  newSlug,
  oldSlug,
  onCancel,
  onConfirm,
  open,
}: EventSlugChangeConfirmDialogProps) => {
  const t = useTranslation();

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
      title={t("events.settings.general.identity.slug.confirmDialog.title")}
      description={t(
        "events.settings.general.identity.slug.confirmDialog.body",
      )}
      cancelLabel={t(
        "events.settings.general.identity.slug.confirmDialog.cancel",
      )}
      confirmLabel={t(
        "events.settings.general.identity.slug.confirmDialog.confirm",
      )}
      confirming={isSubmitting}
      onConfirm={onConfirm}
    >
      <UrlSlugPreview
        prefix="/events/"
        currentLabel={t(
          "events.settings.general.identity.slug.confirmDialog.currentUrl",
        )}
        currentSlug={oldSlug}
        newLabel={t(
          "events.settings.general.identity.slug.confirmDialog.newUrl",
        )}
        newSlug={newSlug}
      />
    </ConfirmDialog>
  );
};
