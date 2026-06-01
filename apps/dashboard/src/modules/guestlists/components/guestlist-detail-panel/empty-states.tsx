import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArrowLeftIcon, PlusIcon, SearchXIcon } from "lucide-react";

type EmptyDetailStateProps = {
  canCreate: boolean;
  onStartCreate: () => void;
};

/** Renders the guestlist detail pane when no guestlist is selected. */
export const EmptyDetailState = ({
  canCreate,
  onStartCreate,
}: EmptyDetailStateProps) => {
  const t = useTranslation();
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <EmptyStateCard
        variant="panel"
        size="default"
        title={t("guestlists.detail.emptyTitle")}
        description={t("guestlists.detail.emptyDescription")}
        actions={
          <Button
            type="button"
            size="sm"
            disabled={!canCreate}
            onClick={onStartCreate}
          >
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t("guestlists.actions.newGuestlist")}
          </Button>
        }
      />
    </div>
  );
};

type NotFoundDetailStateProps = {
  onCloseEditor: () => void;
};

/** Renders the guestlist detail pane when the routed guestlist is unavailable. */
export const NotFoundDetailState = ({
  onCloseEditor,
}: NotFoundDetailStateProps) => {
  const t = useTranslation();
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <EmptyStateCard
        variant="panel"
        size="default"
        icon={SearchXIcon}
        title={t("guestlists.detail.notFoundTitle")}
        description={t("guestlists.detail.notFoundDescription")}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onCloseEditor}
          >
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            {t("guestlists.actions.backToGuestlists")}
          </Button>
        }
      />
    </div>
  );
};
