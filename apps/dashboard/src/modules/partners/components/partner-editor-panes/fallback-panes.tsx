import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { EditorHeader } from "./editor-shell";

export const PartnerLoadingPane = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.loadingTitle")}
        description={t("common.loading")}
        onClose={onClose}
      />
      <div className="px-5 py-4 text-sm text-text-3">{t("common.loading")}</div>
    </>
  );
};

export const PartnerErrorPane = ({
  onClose,
  onRetry,
}: {
  onClose: () => void;
  onRetry: () => void;
}) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.errorTitle")}
        description={t("partners.errors.unknown")}
        onClose={onClose}
      />
      <div className="px-5 py-4">
        <AlertMessage title={t("partners.drawer.errorTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={onRetry}
        >
          {t("partners.list.retry")}
        </Button>
      </div>
    </>
  );
};

export const PartnerNotFoundPane = ({ onClose }: { onClose: () => void }) => {
  const t = useTranslation();
  return (
    <>
      <EditorHeader
        title={t("partners.drawer.notFoundTitle")}
        description={t("partners.errors.unknown")}
        onClose={onClose}
      />
      <div className="px-5 py-4">
        <AlertMessage title={t("partners.drawer.notFoundTitle")}>
          {t("partners.errors.unknown")}
        </AlertMessage>
      </div>
    </>
  );
};
