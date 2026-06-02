import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import type { ReactNode } from "react";

export const DetailPaneFallback = ({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <WorkspacePaneTopbar
        title={t("attendees.detail.title")}
        onClose={onClose}
        closeLabel={t("attendees.detail.close")}
      />
      <WorkspacePaneBody className="p-5">{children}</WorkspacePaneBody>
    </div>
  );
};

export const LoadingBody = () => {
  const t = useTranslation();
  return (
    <div
      className="space-y-3"
      role="status"
      aria-label={t("attendees.detail.loading")}
    >
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
};

export const ErrorBody = () => {
  const t = useTranslation();
  return (
    <AlertMessage tone="error" title={t("attendees.detail.errorTitle")}>
      {t("attendees.list.errorDescription")}
    </AlertMessage>
  );
};

export const NotFoundBody = () => {
  const t = useTranslation();
  return (
    <AlertMessage tone="neutral" title={t("attendees.detail.notFoundTitle")}>
      {t("attendees.detail.notFoundDescription")}
    </AlertMessage>
  );
};
